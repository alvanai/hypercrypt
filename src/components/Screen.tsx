import type { ReactNode } from 'react'
import { useRef } from 'react'
import { useWidthScale } from '../hooks/useScale'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../types'

interface ScreenFrameProps {
  scale: number
  children: ReactNode
  className?: string
}

export function ScreenFrame({ scale, children, className }: ScreenFrameProps) {
  return (
    <div
      className={`screen-frame ${className ?? ''}`}
      style={{ width: CANVAS_WIDTH * scale, height: CANVAS_HEIGHT * scale }}
    >
      <div className="screen-scale" style={{ transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  )
}

interface ScaledPreviewProps {
  children: ReactNode
  className?: string
}

export function ScaledPreview({ children, className }: ScaledPreviewProps) {
  const ref = useRef<HTMLDivElement>(null)
  const scale = useWidthScale(ref, CANVAS_WIDTH)
  return (
    <div ref={ref} className={`scaled-preview ${className ?? ''}`}>
      <div className="scaled-preview-inner" style={{ transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  )
}
