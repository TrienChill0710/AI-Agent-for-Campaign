import toast from '@/components/system/Toast/Toast';

export const toastWarn = (message: string) => toast.warn(message);
export const toastInfo = (message: string) => toast.warn(message);
export const toastError = (message: string) => toast.danger(message);
export const toastSuccess = (message: string) => toast.success(message);
