import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"
import { useTema } from "@/lib/tema"

const Toaster = ({ ...props }: ToasterProps) => {
  const { temaEfectivo } = useTema()
  const esOscuro = temaEfectivo === "oscuro"

  return (
    <Sonner
      theme={esOscuro ? "dark" : "light"}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": esOscuro ? "var(--popover)" : "var(--foreground)",
          "--normal-text": esOscuro ? "var(--popover-foreground)" : "var(--background)",
          "--normal-border": esOscuro ? "var(--border)" : "var(--foreground)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast font-semibold",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
