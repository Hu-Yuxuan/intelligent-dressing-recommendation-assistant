import StepBar from "@/components/StepBar";

export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <StepBar />
      <div className="max-w-2xl mx-auto px-6 pb-16">{children}</div>
    </div>
  );
}
