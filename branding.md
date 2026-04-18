# Darpan Brand Identity

> [!NOTE]
> This document defines the authoritative brand standards for the Darpan ML Monitoring platform. All UI development, documentation, and assets must adhere to these guidelines.

## 1. Core Concept: "The Reflexive Mirror"
Darpan (Hindi for "Mirror") provides a clear, undistorted reflection of ML model behavior. The design should feel precise, transparent, and intelligent.

| Concept | Key Terminology | Visual Metaphor |
|---|---|---|
| **Monitoring** | Reflection | High-contrast clarity |
| **Observation** | Mirror / Observer | Glassmorphism / Depth |
| **Detection** | Distortion / Anomaly | Refraction / Waveforms |
| **Guidance** | Pulse / Signal | Glowing accents |

## 2. Color Palette

### 2.1 Dark Mode (Primary)
Optimal for data-density and low eye strain.

- **Background:** `#020617` (Deepest Space)
- **Surface:** `#0f172a` (Obsidian Navy)
- **Secondary Surface:** `#1e293b` (Slate Depth)
- **Primary Accent:** `#22d3ee` (Cyber Cyan) — Used for "Healthy" signals and primary actions.
- **Secondary Accent:** `#818cf8` (Neon Indigo) — Used for "Observation" and focus elements.
- **Alert:** `#f43f5e` (Pulse Rose) — Used for "Drift" and "Errors".

### 2.2 Light Mode
Professional and accessible.

- **Background:** `#f8fafc` (Alpine Sky)
- **Surface:** `#ffffff` (Pure White)
- **Secondary Surface:** `#f1f5f9` (Cloud Tint)
- **Primary Accent:** `#0891b2` (Deep Cyan)
- **Secondary Accent:** `#4f46e5` (Deep Indigo)

## 3. Typography
We move away from generic browser fonts to emphasize craftsmanship.

- **Display & Headers:** `Outfit` (Bold, 700+)
- **Subheaders:** `Outfit` (Medium, 500)
- **Body & Data:** `Geist Sans` or `Inter` (Regular, 400)
- **Monospace:** `Geist Mono` or `JetBrains Mono` (For metrics and code)

## 4. Design Tokens & Visual Language
- **Corner Radius:** `12px` (Soft but professional)
- **Borders:** `1px solid rgba(255, 255, 255, 0.1)` (Subtle glass borders)
- **Shadows:** Layered, soft blurs (no hard shadows)
- **Backdrop Blur:** `12px` to `20px` for glass panels
- **Gradients:** Use mesh gradients with primary/secondary accents for depth.

## 5. UI Components Guidelines
- **Data Densitiy:** High. Utilize bento grids and tabbed interfaces.
- **Feedback:** Use subtle haptic/visual pulses for alerting states.
- **Motion:** Staggered entry animations, smooth transitions between "Reflection" views.
