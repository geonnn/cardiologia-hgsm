import { useState, type ComponentProps } from 'react'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { cn } from '@/lib/utils'

type PasswordInputProps = Omit<ComponentProps<typeof InputGroupInput>, 'type'> & {
  /** Clases del contenedor (alto, ancho). Las de `className` van al <input>. */
  groupClassName?: string
}

/** Campo de contraseña con botón para mostrarla u ocultarla. */
export function PasswordInput({ groupClassName, className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <InputGroup className={cn('h-11', groupClassName)}>
      <InputGroupInput type={visible ? 'text' : 'password'} className={cn('text-base', className)} {...props} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-sm"
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}
