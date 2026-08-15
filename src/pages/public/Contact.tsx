import { useState } from "react";
import { z } from "zod";
import { Mail } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(255),
  message: z.string().trim().min(10, "Tell us a little more (10 characters minimum)").max(1000),
});

export default function Contact() {
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      setErrors(Object.fromEntries(Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0] ?? ""])));
      return;
    }
    setErrors({});
    const subject = encodeURIComponent(`Farmflow enquiry from ${parsed.data.name}`);
    const body = encodeURIComponent(`${parsed.data.message}\n\nReply to: ${parsed.data.email}`);
    window.location.href = `mailto:hello@farmflow.app?subject=${subject}&body=${body}`;
    toast.success("Opening your email app to send the message.");
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-16">
      <header className="text-center">
        <h1 className="text-4xl font-bold">Contact us</h1>
        <p className="mt-3 text-muted-foreground">
          Questions, cooperative enquiries or a language you would like us to add — we read everything.
        </p>
      </header>

      <Card className="mt-10 space-y-4 p-6">
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} maxLength={100} />
            {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} maxLength={255} />
            {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" rows={5} maxLength={1000} value={values.message}
              onChange={(e) => setValues({ ...values, message: e.target.value })} />
            {errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
          </div>
          <Button type="submit" className="w-full"><Mail className="mr-2 h-4 w-4" /> Send message</Button>
        </form>
      </Card>
    </div>
  );
}
