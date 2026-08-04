type Props = {
  agentId: string
  size?: number
  className?: string
  style?: React.CSSProperties
}

/**
 * DiceBear Bottts avatar — consistent robot face derived from agentId.
 * Uses bottts-neutral for clean, monochrome-friendly style.
 */
export default function AgentAvatar({ agentId, size = 32, className = '', style }: Props) {
  const src = `https://api.dicebear.com/9.x/bottts-neutral/svg?seed=${encodeURIComponent(agentId)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf&backgroundType=gradientLinear`

  return (
    <img
      src={src}
      alt={agentId}
      width={size}
      height={size}
      className={className}
      style={{ borderRadius: '8px', flexShrink: 0, ...style }}
    />
  )
}
