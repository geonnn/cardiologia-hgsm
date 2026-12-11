import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
        // Variante destacada con halo sutil para resaltar excepciones (ej. manejo distinto al sector)
        highlight:
          "border-primary bg-primary font-bold text-primary-foreground shadow-xs ring-2 ring-primary/20 [a]:hover:bg-primary/90",
        // Variante neutra sobre fondo blanco (útil sobre paneles tintados o grises)
        surface:
          "border-border bg-card font-semibold text-primary [a]:hover:bg-muted",
        // Variante suave con tinte del color primario (ej. DNI, motivos, factores de riesgo)
        subtle:
          "border-primary/20 bg-primary/10 font-semibold text-primary [a]:hover:bg-primary/15",
        // Variante de advertencia / aislamiento (tokens del SRS)
        warning:
          "border-amber-300 bg-estado-aislamiento font-semibold text-estado-aislamiento-ink dark:border-estado-aislamiento-ink/25",
        // Variante de estado activo / en curso
        success: "bg-emerald-600 font-semibold text-white",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
        outline:
          "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
        ghost:
          "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-5 px-2 py-0.5 text-xs",
        default: "h-5 px-2 py-0.5 text-sm",
        md: "h-auto px-2.5 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }

function Badge({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      data-size={size}
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants, type BadgeProps }
