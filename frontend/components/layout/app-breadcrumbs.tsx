"use client"

import { usePathname } from "next/navigation"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import React from "react"

export function AppBreadcrumbs() {
  const pathname = usePathname()

  // Generate breadcrumbs based on the current path
  const generateBreadcrumbs = () => {
    // Remove query parameters and split by /
    const paths = pathname.split("?")[0].split("/").filter((p) => p !== "")

    if (paths.length === 0) {
      return (
        <BreadcrumbItem>
          <BreadcrumbPage>Dashboard</BreadcrumbPage>
        </BreadcrumbItem>
      )
    }

    return paths.map((path, index) => {
      const isLast = index === paths.length - 1
      const href = `/${paths.slice(0, index + 1).join("/")}`

      // Format the title (e.g., "model-health" -> "Model Health")
      const title = path
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ")

      return (
        <React.Fragment key={path}>
          <BreadcrumbItem>
            {isLast ? (
              <BreadcrumbPage>{title}</BreadcrumbPage>
            ) : (
              <BreadcrumbLink href={href}>{title}</BreadcrumbLink>
            )}
          </BreadcrumbItem>
          {!isLast && <BreadcrumbSeparator />}
        </React.Fragment>
      )
    })
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {generateBreadcrumbs()}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
