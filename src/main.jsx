import Birthday from './Birthday'
import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {PersonStanding,UserRound,UsersRound,Check,CalendarDays,Clock,MapPin,Users,IndianRupee,ArrowRight,ChevronDown,CheckCircle2,ShieldCheck} from 'lucide-react';
import {events,distances,categories,ageOn,distanceFor,countdown,isOpen} from './events';
import {call,configured,loadCheckout} from './api';
import './style.css';
const rupee=n=>'₹'+n;
function Card({event}){const [expanded,setExpanded]=useState(false);
  const [now, setNow] = useState(Date.now)
  const open = isOpen(event, now)
  useEffect(() => {
    if (!open) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [open])
  return <article className="event-card">
    <div className="event-overview">
      <div className="event-visual">
        <div className="event-photo">
          <img src={event.image} width="1774" height="887" alt={event.branch+' kids marathon'}/>
          <span className="availability">{open && <i/>}{countdown(event, now)}</span>
        </div>
        
      </div>
      <div className="card-content">
        <ul className="facts">
          <li><CalendarDays/><strong>{event.dateLabel}</strong></li>
          <li><Clock/><span>Reporting at <b>7:15 AM</b></span></li>
          <li><MapPin/><span>{event.venue}</span></li>
          <li><Users/><span>Children aged 3&ndash;17 and adults aged 18+</span></li>
          <li><IndianRupee/><span><b>{rupee(150)}</b> per participant</span></li>
        </ul>
        <div className="deadline"><CalendarDays size={21}/><span>Registration deadline</span><b>{event.deadlineLabel}</b></div>
        <button type="button" className="category-toggle" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      Age, distance &amp; participation categories <ChevronDown size={20} className={expanded?'rotate-180':''}/>
    </button>

      </div>
    </div>
    
    {expanded&&<div className="category-grid"><div><h4>Age & distance</h4>{distances.map(([a,d])=><p key={a}>{a}<b>{d} m</b></p>)}</div><div><h4>Participation</h4>{categories.map(c=><p key={c.id}>{c.title}<b>{rupee(c.count*150)}</b></p>)}</div></div>}
  </article>}
const blank=()=>({full_name:'',dob:'',gender:'',standard:'',school_name:''});
function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function Runner({title,runner,onChange,event,adult}){const age=ageOn(runner.dob,event.date);return <fieldset className="runner"><legend>{title}</legend><div className="fields"><Field label="Participant's full name *"><input required maxLength={120} value={runner.full_name} onChange={e=>onChange('full_name',e.target.value)}/></Field><Birthday value={runner.dob} eventDate={event.date} adult={adult} onChange={date=>onChange('dob',date)}/><Field label="Race distance"><output aria-live="polite">{age===null?'Based on date of birth':age+' years on race day · '+distanceFor(age)+' m'}</output></Field><Field label="Gender *"><select required value={runner.gender} onChange={e=>onChange('gender',e.target.value)}><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></select></Field>{!adult&&<><Field label="Standard / Class *"><input required maxLength={50} value={runner.standard} onChange={e=>onChange('standard',e.target.value)}/></Field><Field label="School name *"><input required maxLength={150} value={runner.school_name} onChange={e=>onChange('school_name',e.target.value)}/></Field></>}</div></fieldset>}
const stages = ['Runners', 'Contact', 'Review', 'Payment', 'Confirmed']
const choices = {
  child: [PersonStanding, 'Child', 'Ages 3–17'],
  parent: [UserRound, 'Parent', 'Age 18+'],
  both: [UsersRound, 'Child + parent', 'Two runners']
}

function EntrySummary({category, choose, count, amount}) {
  return <aside className="entry-summary">
    <fieldset>
      <legend>Who&rsquo;s running?</legend>
      <div className="entry-choices">
        {categories.map(({id}) => {
          const [Icon, name, hint] = choices[id]
          return <label key={id}>
            <input type="radio" name="category" value={id} checked={category===id} onChange={()=>choose(id)}/>
            <Icon size={21} aria-hidden="true"/>
            <span>{name}<small>{hint}</small></span>
            {category===id && <Check size={18} aria-hidden="true"/>}
          </label>
        })}
      </div>
    </fieldset>
    <div className="entry-cost" aria-live="polite">
      <span>{count} {count===1?'runner':'runners'} &times; {rupee(150)}</span>
      <strong>{rupee(amount)}</strong>
    </div>
  </aside>
}

function Registration({event}){const stored=()=>{try{return JSON.parse(localStorage.getItem('marathon-pending-'+event.id)||'null')}catch{return null}};const [step,setStep]=useState(()=>stored()?3:0),[category,setCategory]=useState('child'),[child,setChild]=useState(blank),[parent,setParent]=useState(blank),[contact,setContact]=useState({name:'',mobile:'',email:'',address:''}),[consent,setConsent]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState(null),[order,setOrder]=useState(stored);const ref=useRef(),requestId=useRef(crypto.randomUUID());const progressTitle=useRef(null)
const previousStep=useRef(step)
useEffect(()=>{
  if(previousStep.current===step) return
  previousStep.current=step
  progressTitle.current?.focus({preventScroll:true})
  ref.current?.scrollIntoView({block:'start'})
},[step])
const count=order?order.amount/15000:category==='both'?2:1,amount=count*150;const runners=()=>[...(category==='child'||category==='both'?[{...child,role:'child'}]:[]),...(category==='parent'||category==='both'?[{...parent,role:'parent'}]:[])];const update=(setter)=>(k,v)=>setter(p=>({...p,[k]:v}));useEffect(()=>{
  function followRegistrationLink(){
    if(location.hash==='#register-bhayli'){
      history.replaceState(history.state,'','#register-tarsali')
    }
    if(location.hash==='#register-tarsali') ref.current?.scrollIntoView({block:'start'})
  }
  followRegistrationLink()
  window.addEventListener('hashchange',followRegistrationLink)
  return ()=>window.removeEventListener('hashchange',followRegistrationLink)
},[]);function next(e){e.preventDefault();if(!isOpen(event))return setError('Registration closed.');setError('');if(step===0){if(!category)return setError('Choose a participation category.');for(const r of runners()){const age=ageOn(r.dob,event.date);if(age===null||age<3||age>110||(r.role==='child'?age>=18:age<18))return setError('Please enter a valid date of birth for each participant category.')}}setStep(s=>s+1)}
const confirmed = useRef(false)
function finishRegistration(receipt) {
  if (receipt?.status !== 'confirmed') throw new Error('Please check payment status.')
  confirmed.current = true
  setError('')
  setResult(receipt)
  setStep(4)
  try { localStorage.removeItem('marathon-pending-'+event.id) } catch {}
}
async function pay(){setBusy(true);setError('');try{await loadCheckout();if(order){const current=await call('status',{orderId:order.orderId});if(current.status==='confirmed'){finishRegistration(current);setBusy(false);return}}const created=order||await call('create',{requestId:requestId.current,event:event.id,category,runners:runners(),contact,consent});setOrder(created);localStorage.setItem('marathon-pending-'+event.id,JSON.stringify(created));if(created.status==='confirmed'){finishRegistration(created);setBusy(false);return}const checkout=new window.Razorpay({key:created.key,amount:created.amount,currency:'INR',order_id:created.razorpayOrderId,name:'Akshar Public School',description:event.title,prefill:{name:contact.name,email:contact.email,contact:contact.mobile},theme:{color:getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()},handler:async response=>{try{const verified=await call('verify',{orderId:created.orderId,...response});finishRegistration(verified)}catch(e){setError(e.message+' If payment was debited, use Check payment status before paying again.')}finally{setBusy(false)}},modal:{ondismiss:()=>setBusy(false)}});checkout.on('payment.failed',()=>{if(confirmed.current)return;setError('Payment did not complete. Check status before retrying.');setBusy(false)});checkout.open()}catch(e){setError(e.message);setBusy(false)}}async function check(){setBusy(true);setError('');try{const v=await call('status',{orderId:order.orderId});if(v.status==='confirmed'){finishRegistration(v)}else setError('Payment is not confirmed yet. Please check again shortly.')}catch(e){setError(e.message)}finally{setBusy(false)}}if(!isOpen(event)&&step<3)return null;return <section ref={ref} id="register-tarsali" className="registration">
  <header className="entry-progress">
    <h2 tabIndex={-1} ref={progressTitle}>Registration</h2>
    <span aria-live="polite">Step {step+1} of {stages.length} &middot; {stages[step]}</span>
    <progress max={stages.length} value={step+1} aria-label="Registration progress"/>
  </header>
  <form onSubmit={next} className="form-body">
    {step===0&&<div className="entry-layout">
      <EntrySummary category={category} count={count} amount={amount} choose={id=>{
        setCategory(id)
        setError('')
        setConsent(false)
      }}/>
      <div className="entry-fields">
      {(category==='child'||category==='both')&&<Runner title="Child details" runner={child} onChange={update(setChild)} event={event}/ >}{(category==='parent'||category==='both')&&<Runner title="Parent details" runner={parent} onChange={update(setParent)} event={event} adult/>}</div></div>}{step===1&&<><h3>Parent & contact details</h3><p className="muted">We'll use these details to confirm your registration.</p><div className="fields"><Field label="Parent / contact name *"><input required maxLength={120} value={contact.name} onChange={e=>setContact({...contact,name:e.target.value})}/></Field><Field label="Mobile number *"><input required type="tel" pattern="[6-9][0-9]{9}" placeholder="10-digit Indian mobile" value={contact.mobile} onChange={e=>setContact({...contact,mobile:e.target.value})}/></Field><Field label="Email address *"><input type="email" required maxLength={200} value={contact.email} onChange={e=>setContact({...contact,email:e.target.value})}/></Field><Field label="Residential address *"><textarea required maxLength={500} value={contact.address} onChange={e=>setContact({...contact,address:e.target.value})}/></Field></div></>}{step===2&&<><h3>Category & consent</h3><p className="muted">Your distance is calculated using your age on event day.</p><div className="review">{runners().map(r=><div key={r.role}><b>{r.full_name}</b><span>{ageOn(r.dob,event.date)} years · {distanceFor(ageOn(r.dob,event.date))} m · ₹150</span></div>)}</div><label className="consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/> I confirm the details are accurate, agree to participate, and authorize the use of these details for event registration and confirmation SMS. I am the parent or guardian of any child registered here.</label></>}{step===3&&<><h3>Secure payment</h3><p className="muted">Registration is confirmed only after payment is verified.</p><div className="payment-summary"><ShieldCheck/><div>{count} participant{count>1?'s':''} × ₹150</div><strong>{rupee(amount)}</strong></div>{!configured&&<p className="error">Payment service is not configured. Contact the organising branch.</p>}<button type="button" className="primary" disabled={busy||!configured} onClick={pay}>{busy?'Please wait…':'Pay '+rupee(amount)+' securely'} <ArrowRight/></button>{order&&<button type="button" className="secondary mt-3" disabled={busy} onClick={check}>Check payment status</button>}</>}{step===4&&<div className="success"><CheckCircle2 size={58}/><h3>Registration confirmed!</h3><p>Your payment has been verified. Keep this order reference for your records.</p><strong>{result?.orderId}</strong><p>{result?.smsStatus==='sent'?'Confirmation SMS sent.':'Confirmation SMS status: '+(result?.smsStatus||'pending')}</p><button type="button" className="secondary" onClick={()=>window.print()}>Print confirmation</button></div>}{step!==4&&error&&<p role="alert" className="error">{error}</p>}{step<3&&<div className="form-actions">{step>0&&<button type="button" className="secondary" onClick={()=>{setError('');setStep(s=>s-1)}}>Back</button>}<button className="primary" type="submit">{['Contact details','Review entry','Go to payment'][step]} <ArrowRight size={18}/></button></div>}</form></section>}
function App(){return <main className="shell"><header className="race-heading">
  <span className="branch">{events[0].branch}</span>
  <h1>Mission Sanjeevani <span>{events[0].title}</span></h1>
</header><section id="events"><Card event={events[0]}/><Registration event={events[0]}/></section><footer>Need help? <a href="tel:+918141487116">81414 87116</a></footer></main>}
createRoot(document.getElementById('root')).render(<App/>);


