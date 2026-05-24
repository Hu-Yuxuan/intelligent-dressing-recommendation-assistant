import StepBar from "@/components/StepBar";

export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <StepBar />
      <div className="max-w-3xl mx-auto px-6 md:px-12 pb-16">{children}</div>
    </div>
  );
}
