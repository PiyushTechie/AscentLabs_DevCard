import { motion, useInView } from 'framer-motion'
import { useMemo, useRef } from 'react'

export interface BlurTextProps {
  text: string
  effect?: 'blur' | 'fade'
  animateBy?: 'words' | 'letters'
  direction?: 'top' | 'bottom'
  staggerFrom?: 'start' | 'end' | 'center'
  trigger?: 'view' | 'mount'
  delay?: number
  stepDuration?: number
  blur?: number
  distance?: number
  onAnimationComplete?: () => void
  className?: string
}

export function BlurText({
  text,
  effect = 'blur',
  animateBy = 'words',
  direction = 'top',
  staggerFrom = 'start',
  trigger = 'view',
  delay = 200,
  stepDuration = 0.35,
  blur = 10,
  distance = 50,
  onAnimationComplete,
  className = '',
}: BlurTextProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.2 })
  const shouldAnimate = trigger === 'mount' ? true : inView

  const segments = useMemo(() => {
    if (animateBy === 'letters') {
      return text.split('')
    }
    return text.split(' ')
  }, [text, animateBy])

  const yOffset = direction === 'top' ? -distance : distance
  const blurFilter = effect === 'blur' ? `blur(${blur}px)` : 'blur(0px)'

  function getDelaySeconds(index: number): number {
    const total = segments.length
    const step = delay / 1000
    if (staggerFrom === 'end') {
      return (total - 1 - index) * step
    }
    if (staggerFrom === 'center') {
      const center = (total - 1) / 2
      return Math.abs(index - center) * step
    }
    return index * step
  }

  return (
    <span ref={ref} className={`inline-flex flex-wrap justify-center ${className}`}>
      {segments.map((segment, index) => {
        const isLast = index === segments.length - 1
        return (
          <motion.span
            key={`${segment}-${index}`}
            initial={{
              opacity: 0,
              y: yOffset,
              filter: blurFilter,
            }}
            animate={
              shouldAnimate
                ? {
                    opacity: [0, 0.6, 1],
                    y: [yOffset, direction === 'top' ? 4 : -4, 0],
                    filter: [blurFilter, 'blur(4px)', 'blur(0px)'],
                  }
                : {
                    opacity: 0,
                    y: yOffset,
                    filter: blurFilter,
                  }
            }
            transition={{
              duration: stepDuration * 2,
              times: [0, 0.5, 1],
              delay: getDelaySeconds(index),
              ease: 'easeOut',
            }}
            onAnimationComplete={isLast ? onAnimationComplete : undefined}
            className="inline-block will-change-[transform,filter,opacity]"
          >
            {segment === ' ' ? '\u00A0' : segment}
            {animateBy === 'words' && index < segments.length - 1 ? '\u00A0' : ''}
          </motion.span>
        )
      })}
    </span>
  )
}
