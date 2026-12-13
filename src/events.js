export const events = [{id:'tarsali',branch:'APS Tarsali',title:'Marathon 4.0',date:'2027-01-03',dateLabel:'03 January 2027',deadline:'2026-12-27',deadlineLabel:'27 December 2026',venue:'Aakruti Heights, behind Legend Hotel, N.H.-8 Bypass Road (behind Hotel Sarvottam), Tarsali, Vadodara, Gujarat 390009',image:'/bhayli-kids.png',phone:'8141487116'}];
export const distances = [['3–6 years',200],['7–10 years',600],['11–14 years',1200],['15–17 years',1500],['18 years & above',3000]];
export const categories = [{id:'child',title:'Child participant',description:'Child aged 3–17 runs',count:1},{id:'parent',title:'Parent participant',description:'Parent runs (18+)',count:1},{id:'both',title:'Parent and child',description:'Parent and child both run',count:2}];
export function ageOn(dob,date){if(!/^\d{4}-\d{2}-\d{2}$/.test(dob||''))return null; const d=new Date(dob+'T00:00:00Z'); if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==dob)return null;return Number(date.slice(0,4))-Number(dob.slice(0,4))-(date.slice(5)<dob.slice(5)?1:0)}
export function distanceFor(age){return age===null||age<3?null:age<=6?200:age<=10?600:age<=14?1200:age<=17?1500:3000}

function closesAt(event) {
  return Date.parse(event.deadline + 'T23:59:59+05:30') + 1000
}
export function isOpen(event, now = Date.now()) {
  return now < closesAt(event)
}
export function countdown(event, now = Date.now()) {
  if (!isOpen(event, now)) return 'Registration closed'
  const seconds = Math.ceil((closesAt(event) - now) / 1000)
  const days = Math.floor(seconds / 86400)
  const time = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
  return (days ? days + 'd ' : '') + time + ' left to register'
}
