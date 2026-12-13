import { useState } from "react";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface FormIconInputProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> {
  control: Control<TFieldValues>;
  name: TName;
  placeholder: string;
  icon: LucideIcon;
  type?: "text" | "email" | "password" | "tel";
  autoComplete?: string;
  disabled?: boolean;
  description?: string;
  className?: string;
}

export function FormIconInput<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>({
  control,
  name,
  placeholder,
  icon: Icon,
  type = "text",
  autoComplete,
  disabled = false,
  description,
  className,
}: FormIconInputProps<TFieldValues, TName>) {
  const [showPassword, setShowPassword] = useState(false);
  const isPasswordField = type === "password";
  const resolvedType = isPasswordField
    ? showPassword
      ? "text"
      : "password"
    : type;

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className={className}>
          <div className="relative flex items-center">
            <Icon
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute left-4 size-4.5 transition-colors",
                fieldState.error
                  ? "text-destructive"
                  : "text-[#6d827a]",
              )}
            />
            <FormControl>
              <Input
                {...field}
                type={resolvedType}
                placeholder={placeholder}
                autoComplete={autoComplete}
                disabled={disabled}
                className={cn(
                  "h-12 rounded-xl bg-[#eef1ef] pl-11 text-[15px] text-[#244b3e] placeholder:text-[#7c8c86]",
                  isPasswordField ? "pr-11" : "pr-4",
                  fieldState.error &&
                    "border-destructive/60 bg-red-50/40 focus-visible:ring-destructive/25",
                )}
              />
            </FormControl>
            {isPasswordField && (
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={disabled}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 inline-flex size-8 items-center justify-center rounded-lg text-[#6d827a] transition-colors hover:bg-black/5 hover:text-[#244b3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
              >
                {showPassword ? (
                  <EyeOff className="size-4.5" />
                ) : (
                  <Eye className="size-4.5" />
                )}
              </button>
            )}
          </div>
          {description && (
            <FormDescription className="px-1">{description}</FormDescription>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
