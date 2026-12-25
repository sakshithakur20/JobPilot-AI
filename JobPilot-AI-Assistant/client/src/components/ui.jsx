import { motion } from "framer-motion";
export function Page({ children, className = "" }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8 ${className}`}
    >
      {children}
    </motion.main>
  );
}
export function Badge({ children, tone = "blue" }) {
  const c = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
    slate: "bg-slate-100 text-slate-600",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${c[tone]}`}
    >
      {children}
    </span>
  );
}
export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="card grid min-h-72 place-items-center p-8 text-center">
      <div>
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-brand">
          <Icon />
        </div>
        <h3 className="font-bold">{title}</h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>
        {action}
      </div>
    </div>
  );
}
