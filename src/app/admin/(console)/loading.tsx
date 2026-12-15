import { Skeleton } from "@/components/ui/card";

export default function AdminLoading() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-24 w-full" />
      <div className="grid grid-cols-12 gap-6">
        <Skeleton className="h-72 col-span-12 lg:col-span-7" />
        <Skeleton className="h-72 col-span-12 lg:col-span-5" />
      </div>
    </div>
  );
}
