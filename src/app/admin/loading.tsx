export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-3 w-20 bg-[#E6E1D6] rounded-full" />
        <div className="h-9 w-56 bg-[#E6E1D6] rounded-2xl" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-3xl bg-white border border-[#141414]/6 p-5 space-y-3"
          >
            <div className="h-3 w-24 bg-[#F2EFE9] rounded-full" />
            <div className="h-7 w-20 bg-[#E6E1D6] rounded-xl" />
            <div className="h-2.5 w-28 bg-[#F2EFE9] rounded-full" />
          </div>
        ))}
      </div>
      <div className="h-56 rounded-3xl bg-white border border-[#141414]/6" />
    </div>
  );
}
