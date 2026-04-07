"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react"

interface ConfusionMatrixProps {
  title?: string
  modelId?: string
}

export function ConfusionMatrix({ title = "Confusion Matrix", modelId }: ConfusionMatrixProps) {
  const [loading, setLoading] = useState(true)

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] w-full flex items-center justify-center">
            <Skeleton height={120} width="60%" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">No confusion matrix data available</p>
      </CardContent>
    </Card>
  )
}