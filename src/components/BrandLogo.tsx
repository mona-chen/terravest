type BrandLogoProps = {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
};

export default function BrandLogo({ tone = 'dark', size = 'md', showWordmark = true, className = '' }: BrandLogoProps) {
  const dimensions = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const typography = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="TerraVest">
    <img src="/logo.svg" alt="" className={`${dimensions} shrink-0`} />
    {showWordmark && <span className={`font-sora ${typography} font-semibold tracking-tight ${tone === 'light' ? 'text-white' : 'text-[#10251E]'}`}>Terra<span className={tone === 'light' ? 'text-[#B8D2C3]' : 'text-[#4D8066]'}>Vest</span></span>}
  </span>;
}
