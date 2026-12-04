import type { Metadata } from "next";
import { ContactPageClient } from "@/components/storefront/contact-page-client";

export const metadata: Metadata = {
  title: "Contact | BIJOU Caffe",
  description: "Get in touch with BIJOU Caffe. Whether you're planning a visit, placing an order, or have a question, we're always happy to hear from you.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact | BIJOU Caffe",
    description: "Get in touch with BIJOU Caffe. We're always happy to hear from you.",
    url: "/contact",
    type: "website",
  },
};

export default function ContactPage() {
  return <ContactPageClient />;
}
