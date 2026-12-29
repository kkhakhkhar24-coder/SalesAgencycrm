import { LoadingState } from "@/components/shared/page-helpers";

export default function DashboardLoading() {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white animate-page-enter">
      <LoadingState />
    </div>
  );
}
