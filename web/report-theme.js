// Shared by both offline brief formats. No external fonts or referenced graphics.
export const reportTheme=`
header strong,header b{font-size:12px;font-weight:650;text-transform:uppercase;letter-spacing:.1em}
header strong:before,header b:before{content:"";display:inline-block;vertical-align:-4px;
  width:21px;height:20px;margin-right:9px;background:currentColor;
  clip-path:polygon(0 0,0 100%,25% 100%,25% 45%,0 0,15% 0,52% 100%,85% 100%,48% 0,15% 0,75% 0,75% 55%,100% 100%,100% 0)}
h1,h2{font-family:"Segoe UI Variable Display","Segoe UI",Helvetica,Arial,sans-serif;font-weight:550}
a{text-underline-offset:3px}
@media screen{
  :root{color-scheme:dark}
  body{background:#08090a;color:#d2d6da}
  main{background:#111315;border:1px solid #323437;margin:24px auto;padding:clamp(20px,5vw,64px)}
  header{border-top:0;border-bottom:1px solid #494d50;padding:0 0 20px;margin-bottom:24px}
  h1,h2,h3,header strong,header b,aside strong,.lede{color:#f5f6f7}
  .tag,.kicker,dt,header,footer,.source,.receiverSides code{color:#adb4ba}
  .tag,.kicker,code{font-family:Consolas,monospace}
  a,code,.rowEvidence summary{color:#e5e9ed}
  aside,.caution{color:#e7e9eb;border-left:2px solid #abaeb2;background:#1d2023;padding:12px 18px}
  .warn{color:#f5f5f5}
  section,article,footer,.claim,.file,.rowEvidence,.pairYears th,.pairYears td,.receiverSides li,.breakdown li{border-color:#414447}
  @media(max-width:700px){main{margin:0;border:0}}
}
@media print{header strong:before,header b:before{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
`;