import { Skeleton } from "@/components/ui/card";

export default function DashboardLoading() {
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-12 gap-6">
        <Skeleton className="h-36 col-span-12 lg:col-span-7" />
        <Skeleton className="h-36 col-span-12 lg:col-span-5" />
      </div>
      <div className="grid grid-cols-12 gap-6">
        <Skeleton className="h-80 col-span-12 sm:col-span-6 lg:col-span-4" />
        <Skeleton className="h-80 col-span-12 sm:col-span-6 lg:col-span-4" />
        <Skeleton className="h-80 col-span-12 sm:col-span-6 lg:col-span-4" />
      </div>
    </div>
  );
}
