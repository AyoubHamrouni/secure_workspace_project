import clsx from 'clsx';

interface SkeletonProps {
  className?: string;
}

const Skeleton = ({ className }: SkeletonProps) => {
  return (
    <div 
      className={clsx(
        "animate-pulse bg-white/[0.03] border border-white/[0.05] rounded-xl overflow-hidden relative",
        "after:absolute after:inset-0 after:-translate-x-full after:animate-[shimmer_2s_infinite] after:bg-gradient-to-r after:from-transparent after:via-white/[0.05] after:to-transparent",
        className
      )}
    />
  );
};

export default Skeleton;
