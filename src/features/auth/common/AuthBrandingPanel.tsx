export const AuthBrandingPanel = () => {
  return (
    <aside className="hidden md:flex md:col-span-5 bg-[#121f3d] text-[#ffffff] flex-col px-10 py-10 lg:px-14 lg:py-12">
      <div className="text-3xl font-bold tracking-tight">SmartHire</div>

      <div className="flex-1 flex flex-col items-center justify-center py-12">
        <div className="max-w-md space-y-4">
          <h1 className="text-2xl lg:text-[34px] font-bold leading-tight tracking-tight text-[#ffffff]">
            Where Talent Meets Opportunity.
          </h1>

          <div className="space-y-1.5 text-sm leading-relaxed text-[#b6c2d9]">
            <p>A Smarter Way to Hire. A Better Way to Grow.</p>
            <p>
              Bringing great people and great opportunities together through
              intelligent hiring.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};
