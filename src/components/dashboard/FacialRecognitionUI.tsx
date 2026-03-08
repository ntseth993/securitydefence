import { cn } from "@/lib/utils";

/** SVG facial wireframe mesh overlay — simulates biometric landmark detection */
export const FacialMesh = ({ isScanning, className }: { isScanning: boolean; className?: string }) => (
  <svg viewBox="0 0 200 260" className={cn("w-full h-full", className)} xmlns="http://www.w3.org/2000/svg">
    {/* Facial wireframe triangles */}
    <g stroke="hsl(52, 100%, 50%)" strokeWidth="0.6" fill="none" opacity={isScanning ? 1 : 0.7}>
      {/* Forehead */}
      <polygon points="100,10 60,35 140,35" className={isScanning ? "animate-pulse" : ""} />
      <polygon points="60,35 40,65 100,50" />
      <polygon points="140,35 160,65 100,50" />
      <polygon points="100,10 60,35 100,50" />
      <polygon points="100,10 140,35 100,50" />
      
      {/* Left eye region */}
      <polygon points="55,70 75,62 75,78" />
      <polygon points="75,62 95,70 75,78" />
      <polygon points="40,65 55,70 60,35" />
      <polygon points="55,70 75,62 60,35" />
      
      {/* Right eye region */}
      <polygon points="105,70 125,62 125,78" />
      <polygon points="125,62 145,70 125,78" />
      <polygon points="160,65 145,70 140,35" />
      <polygon points="145,70 125,62 140,35" />
      
      {/* Nose bridge */}
      <polygon points="95,70 100,50 105,70" />
      <polygon points="95,70 100,100 85,90" />
      <polygon points="105,70 100,100 115,90" />
      <polygon points="95,70 105,70 100,100" />
      
      {/* Nose base */}
      <polygon points="85,90 100,100 80,105" />
      <polygon points="115,90 100,100 120,105" />
      <polygon points="80,105 100,110 100,100" />
      <polygon points="120,105 100,110 100,100" />
      
      {/* Cheeks */}
      <polygon points="40,65 55,70 35,110" />
      <polygon points="55,70 75,78 55,110" />
      <polygon points="75,78 85,90 55,110" />
      <polygon points="160,65 145,70 165,110" />
      <polygon points="145,70 125,78 145,110" />
      <polygon points="125,78 115,90 145,110" />
      
      {/* Mouth */}
      <polygon points="80,105 100,110 75,130" />
      <polygon points="120,105 100,110 125,130" />
      <polygon points="75,130 100,140 100,110" />
      <polygon points="125,130 100,140 100,110" />
      
      {/* Chin */}
      <polygon points="75,130 100,140 65,160" />
      <polygon points="125,130 100,140 135,160" />
      <polygon points="65,160 100,175 100,140" />
      <polygon points="135,160 100,175 100,140" />
      
      {/* Jawline */}
      <polygon points="35,110 55,110 50,145" />
      <polygon points="50,145 65,160 55,110" />
      <polygon points="55,110 75,130 65,160" />
      <polygon points="165,110 145,110 150,145" />
      <polygon points="150,145 135,160 145,110" />
      <polygon points="145,110 125,130 135,160" />
      
      {/* Lower jaw */}
      <polygon points="50,145 65,160 100,175" />
      <polygon points="150,145 135,160 100,175" />
    </g>
    
    {/* Landmark dots */}
    <g fill="hsl(52, 100%, 50%)">
      {/* Key facial points */}
      {[
        [100,10],[60,35],[140,35],[100,50],[40,65],[160,65],
        [55,70],[75,62],[75,78],[95,70],[105,70],[125,62],[125,78],[145,70],
        [85,90],[115,90],[100,100],[80,105],[120,105],[100,110],
        [75,130],[125,130],[100,140],[65,160],[135,160],[100,175],
        [35,110],[165,110],[50,145],[150,145],[55,110],[145,110],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="1.8" opacity={isScanning ? 1 : 0.8}>
          {isScanning && (
            <animate attributeName="r" values="1.2;2.5;1.2" dur={`${1.5 + (i % 5) * 0.2}s`} repeatCount="indefinite" />
          )}
        </circle>
      ))}
    </g>

    {/* Scanning line */}
    {isScanning && (
      <line x1="20" x2="180" stroke="hsl(52, 100%, 50%)" strokeWidth="1" opacity="0.6">
        <animate attributeName="y1" values="0;260;0" dur="2s" repeatCount="indefinite" />
        <animate attributeName="y2" values="0;260;0" dur="2s" repeatCount="indefinite" />
      </line>
    )}
  </svg>
);

/** Confidence bar visualization */
export const ConfidenceBar = ({ label, value, color = "primary" }: { label: string; value: number; color?: string }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between">
      <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className={cn("font-mono text-[10px] font-bold", `text-${color}`)}>{value.toFixed(1)}%</span>
    </div>
    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
      <div
        className={cn("h-full rounded-full transition-all duration-1000", `bg-${color}`)}
        style={{ width: `${value}%` }}
      />
    </div>
  </div>
);

/** Biometric data readout line */
export const DataReadout = ({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) => (
  <div className="flex items-center justify-between border-b border-border/50 py-1.5">
    <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{label}</span>
    <span className={cn("font-mono text-[10px] font-semibold", highlight ? "text-warning" : "text-foreground")}>{value}</span>
  </div>
);
