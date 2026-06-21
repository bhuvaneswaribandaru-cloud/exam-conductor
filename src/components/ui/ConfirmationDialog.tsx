import { Dialog, DialogContent } from './Dialog'
import { Button } from './Button'

interface ConfirmationDialogProps {
  open: boolean
  onOpenChange?: (open: boolean) => void
  /** Convenience alias — called when the dialog should close */
  onClose?: () => void
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  isLoading?: boolean
  variant?: 'destructive' | 'primary'
}

function ConfirmationDialog({
  open,
  onOpenChange,
  onClose,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  isLoading,
  variant = 'destructive',
}: ConfirmationDialogProps) {
  const handleOpenChange = (v: boolean) => {
    onOpenChange?.(v)
    if (!v) onClose?.()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent title={title} description={description} showClose={false}>
        <div className="flex justify-end gap-3 mt-6">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isLoading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant}
            onClick={onConfirm}
            isLoading={isLoading}
            loadingText="Please wait..."
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export { ConfirmationDialog }
export type { ConfirmationDialogProps }
