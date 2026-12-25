/** Normalised autocorrelation of microphone samples. Ignore silence and unvoiced noise. */
export function voicePitch(samples:Float32Array, rate:number){
  const low=Math.floor(rate/450), high=Math.ceil(rate/70)
  const stride=Math.max(1,Math.floor(rate/12000))
  const start=Math.max(0,samples.length-Math.floor(rate*.05))
  let previous=0, rising=false
  for(let lag=low;lag<=high;lag+=stride){
    let dot=0,a=0,b=0
    for(let i=start;i<samples.length-high;i+=stride){
      const x=samples[i]!,y=samples[i+lag]!
      dot+=x*y; a+=x*x; b+=y*y
    }
    if(a<.001)return 0
    const corr=dot/Math.sqrt(a*b||1)
    if(rising && corr<previous && previous>.76)return Math.round(rate/(lag-stride))
    rising=corr>previous
    previous=corr
  }
  return 0
}
