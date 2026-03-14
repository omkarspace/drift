/**
 * Data Downsampling Utilities
 * 
 * Implements Largest-Triangle-Three-Buckets (LTTB) algorithm for
 * downsampling time-series data while preserving visual appearance.
 * 
 * This prevents UI freeze when rendering large datasets (10k+ points)
 * in Recharts or other visualization libraries.
 * 
 * Usage:
 *   const downsampled = downsampleLTTB(data, 500) // Downsample to 500 points
 */

export interface DataPoint {
  time: number;
  value: number;
  [key: string]: number | string | undefined;
}

/**
 * Largest Triangle Three Buckets (LTTB) downsampling algorithm
 * 
 * This algorithm preserves the visual shape of the data while reducing
 * the number of points. It's particularly good for time-series data
 * where you want to maintain peaks and valleys.
 * 
 * Time complexity: O(n)
 * Space complexity: O(n) for the output array
 */
export function downsampleLTTB(
  data: DataPoint[],
  targetPoints: number,
  timeKey: string = 'time',
  valueKey: string = 'value'
): DataPoint[] {
  if (!data || data.length <= targetPoints) {
    return data;
  }

  if (targetPoints < 3) {
    // Need at least 3 points to represent data
    return [data[0], data[Math.floor(data.length / 2)], data[data.length - 1]];
  }

  const n = data.length;
  const sampled: DataPoint[] = [];
  
  // Always include the first point
  sampled.push(data[0]);

  // Each bucket will contain roughly this many points
  const bucketSize = (n - 2) / (targetPoints - 2);

  let a = 0; // Previous selected point index

  for (let i = 0; i < targetPoints - 2; i++) {
    // Calculate bucket boundaries
    const bucketStart = Math.floor((i + 0) * bucketSize) + 1;
    const bucketEnd = Math.floor((i + 1) * bucketSize) + 1;
    
    // Calculate average point of next bucket
    let avgX = 0;
    let avgY = 0;
    const nextBucketStart = bucketEnd;
    const nextBucketEnd = Math.min(
      Math.floor((i + 2) * bucketSize) + 1,
      n - 1
    );
    
    for (let j = nextBucketStart; j < nextBucketEnd; j++) {
      const point = data[j];
      const x = typeof point[timeKey] === 'number' ? point[timeKey] : 0;
      const y = typeof point[valueKey] === 'number' ? point[valueKey] : 0;
      avgX += x;
      avgY += y;
    }
    
    const nextBucketSize = nextBucketEnd - nextBucketStart;
    if (nextBucketSize > 0) {
      avgX /= nextBucketSize;
      avgY /= nextBucketSize;
    }

    // Get current point
    const pointA = data[a];
    const xa = typeof pointA[timeKey] === 'number' ? pointA[timeKey] : 0;
    const ya = typeof pointA[valueKey] === 'number' ? pointA[valueKey] : 0;

    let maxArea = -1;
    let maxAreaIndex = bucketStart;

    // Find point in current bucket with maximum triangle area
    for (let j = bucketStart; j < bucketEnd; j++) {
      const point = data[j];
      const x = typeof point[timeKey] === 'number' ? point[timeKey] : 0;
      const y = typeof point[valueKey] === 'number' ? point[valueKey] : 0;
      
      // Calculate area of triangle (using 2D cross product)
      const area = Math.abs(
        (xa - avgX) * (y - ya) - (x - xa) * (avgY - ya)
      ) / 2;

      if (area > maxArea) {
        maxArea = area;
        maxAreaIndex = j;
      }
    }

    sampled.push(data[maxAreaIndex]);
    a = maxAreaIndex;
  }

  // Always include the last point
  sampled.push(data[n - 1]);

  return sampled;
}

/**
 * Average downsampling
 * 
 * Simple algorithm that averages all points in each bucket.
 * Good for smooth data, but may miss peaks/valleys.
 */
export function downsampleAverage(
  data: DataPoint[],
  targetPoints: number,
  timeKey: string = 'time',
  valueKey: string = 'value'
): DataPoint[] {
  if (!data || data.length <= targetPoints) {
    return data;
  }

  const n = data.length;
  const bucketSize = n / targetPoints;
  const sampled: DataPoint[] = [];

  for (let i = 0; i < targetPoints; i++) {
    const start = Math.floor(i * bucketSize);
    const end = Math.min(Math.floor((i + 1) * bucketSize), n);
    
    if (start >= n) break;

    let sum = 0;
    let count = 0;
    let avgTime = 0;

    for (let j = start; j < end; j++) {
      const point = data[j];
      const val = typeof point[valueKey] === 'number' 
        ? point[valueKey] as number 
        : 0;
      const time = typeof point[timeKey] === 'number' 
        ? point[timeKey] as number 
        : j;

      sum += val;
      avgTime += time;
      count++;
    }

    if (count > 0) {
      const result: DataPoint = {
        time: avgTime / count,
        value: sum / count,
      };
      sampled.push(result);
    }
  }

  return sampled;
}

/**
 * Adaptive downsampling - chooses algorithm based on data characteristics
 */
export function downsampleAdaptive(
  data: DataPoint[],
  targetPoints: number,
  timeKey: string = 'time',
  valueKey: string = 'value'
): DataPoint[] {
  if (!data || data.length <= targetPoints) {
    return data;
  }

  const n = data.length;
  
  // For small datasets, no downsampling needed
  if (targetPoints >= n) {
    return data;
  }

  // Calculate data variance to choose algorithm
  let sum = 0;
  let sumSq = 0;
  for (const point of data) {
    const val = typeof point[valueKey] === 'number' 
      ? point[valueKey] as number 
      : 0;
    sum += val;
    sumSq += val * val;
  }
  const mean = sum / n;
  const variance = (sumSq / n) - (mean * mean);
  const stdDev = Math.sqrt(variance);

  // For high-variance data (many peaks/valleys), use LTTB
  // For low-variance data (smooth), use average
  if (stdDev > 0.1) {
    return downsampleLTTB(data, targetPoints, timeKey, valueKey);
  } else {
    return downsampleAverage(data, targetPoints, timeKey, valueKey);
  }
}

/**
 * Hook for using downsampling in React components
 * Use this inside a useEffect to downsample data when it changes
 */
export function useDownsampledData(
  data: DataPoint[] | null,
  maxPoints: number = 500,
  timeKey: string = 'time',
  valueKey: string = 'value'
): DataPoint[] {
  // Simple synchronous downsampling - works well for most cases
  if (!data || data.length <= maxPoints) {
    return data || [];
  }

  // For very large datasets, use adaptive sampling
  return downsampleAdaptive(data, maxPoints, timeKey, valueKey);
}
