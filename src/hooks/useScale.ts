import { useEffect, useState } from 'react'

export function useFitScale(
  ref: React.RefObject<HTMLElement | null>,
  baseWidth: number,
  baseHeight: number,
  maxScale = 2,
  padding = 0.94,
): number {
  const [scale, setScale] = useState(0.5)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const rect = element.getBoundingClientRect()
      if (rect.width < 10 || rect.height < 10) return
      const next = Math.min(rect.width / baseWidth, rect.height / baseHeight) * padding
      setScale(Math.max(0.1, Math.min(next, maxScale)))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, baseWidth, baseHeight, maxScale, padding])

  return scale
}

export function useWidthScale(ref: React.RefObject<HTMLElement | null>, baseWidth: number): number {
  const [scale, setScale] = useState(0.5)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const width = element.getBoundingClientRect().width
      if (width > 1) setScale(width / baseWidth)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, baseWidth])

  return scale
}
