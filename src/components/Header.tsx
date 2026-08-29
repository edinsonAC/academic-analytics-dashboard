export default function Header() {
  return (
    <header className="bg-primary text-primary-foreground shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14">

          <div className="flex items-center gap-3">
            <span className="font-serif text-lg tracking-tight">
              Academic Analytics
            </span>

            <span className="hidden sm:block text-xs bg-white/15 px-2 py-0.5 rounded font-mono">
              v0.1
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-primary-foreground hidden sm:block font-mono">
              Prof. Marco Adarme
            </span>

            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm font-medium">
              👤
            </div>
          </div>

        </div>
      </div>
    </header>
  );
}