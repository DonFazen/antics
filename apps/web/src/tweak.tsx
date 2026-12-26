// Live customising. vite.config.ts wraps the component each demo imports in
// `tweakable`, so a control in the panel can change any prop of the running
// component without the demo knowing about it.
import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'

export type Values = Record<string, unknown>

interface Tweaks {
  values: Values
  /** Changes when the component has to start again to pick a value up. */
  run: number
  /** The props the demo itself passes, and which of them it has just changed. */
  report: (props: Values, changed: string[]) => void
}

export const TweakContext = createContext<Tweaks | null>(null)

const simple = (v: unknown) => v === null || typeof v !== 'object'

export function tweakable(Component: ComponentType<any>) {
  return function Tweakable(props: Values) {
    const ctx = useContext(TweakContext)
    const last = useRef<Values | null>(null)
    useEffect(() => {
      const prev = last.current
      last.current = props
      if (!ctx) return
      // whoever touched a prop last wins: the demo's own buttons keep working
      const changed = prev ? Object.keys(props).filter((k) => simple(props[k]) && typeof props[k] !== 'function' && props[k] !== prev[k]) : []
      if (!prev || changed.length) ctx.report(props, changed)
    })
    return createElement(Component, { ...props, ...ctx?.values, key: ctx?.run })
  }
}

/** Everything a component page needs: the changed values and what the demo started with. */
export function useTweaks() {
  const [values, setValues] = useState<Values>({})
  const [base, setBase] = useState<Values>({})
  const [run, setRun] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const ctx = useMemo<Tweaks>(
    () => ({
      values,
      run,
      report: (props, changed) => {
        setBase((b) => (changed.length ? { ...b, ...Object.fromEntries(changed.map((k) => [k, props[k]])) } : { ...props, ...b }))
        if (changed.length) setValues((v) => (changed.some((k) => k in v) ? Object.fromEntries(Object.entries(v).filter(([k]) => !changed.includes(k))) : v))
      },
    }),
    [values, run],
  )

  return {
    ctx,
    values,
    base,
    set(name: string, value: unknown, restart: boolean) {
      setValues((v) => ({ ...v, [name]: value }))
      clearTimeout(timer.current)
      if (restart) timer.current = setTimeout(() => setRun((n) => n + 1), 180)
    },
    clear() {
      setValues({})
      setRun((n) => n + 1)
    },
  }
}
export type TweakState = ReturnType<typeof useTweaks>
