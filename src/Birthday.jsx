import React, {useRef, useState} from 'react'
import {CalendarDays, ChevronLeft, ChevronRight, X} from 'lucide-react'
import {ageOn} from './events'
import './birthday.css'

const months = 'January February March April May June July August September October November December'.split(' ')
const pad = n => String(n).padStart(2,'0')

export default function Birthday({value, eventDate, adult, onChange}) {
  const dialog = useRef(null)
  const eventYear = Number(eventDate.slice(0,4))
  const first = eventYear - (adult ? 111 : 18)
  const last = eventYear - (adult ? 18 : 3)
  const minPage = first*12 + Number(eventDate.slice(5,7))-1
  const maxPage = last*12 + Number(eventDate.slice(5,7))-1
  const [page, setPage] = useState(0)
  const year = Math.floor(page/12), month = page%12
  const [y,m,d] = (value || '').split('-')
  function open() {
    setPage(value ? Number(y)*12 + Number(m)-1 : (eventYear-(adult ? 35 : 10))*12)
    dialog.current.showModal()
  }
  const close = () => dialog.current.close()
  return <div className="field birthday">
    <span>Date of birth *</span>
    <button type="button" className="birth-trigger" aria-haspopup="dialog" onClick={open}
      aria-label={'Date of birth, ' + (value || 'choose date')}>
      {value ? d+' '+months[m-1]+' '+y : 'Select date of birth'} <CalendarDays size={20}/>
    </button>
    <dialog ref={dialog} aria-label="Choose date of birth" onClick={e=>{if(e.target===dialog.current) close()}}>
      <div className="birth-panel">
        <header><CalendarDays size={21}/> Date of birth
          <button type="button" aria-label="Close calendar" onClick={close}><X size={20}/></button>
        </header>
        <nav aria-label="Calendar month">
          <button type="button" aria-label="Previous month" disabled={page<=minPage} onClick={()=>setPage(page-1)}><ChevronLeft/></button>
          <select aria-label="Month" value={month} onChange={e=>setPage(year*12+Number(e.target.value))}>
            {months.map((name,i)=><option key={name} value={i} disabled={year*12+i<minPage || year*12+i>maxPage}>{name}</option>)}
          </select>
          <select aria-label="Year" value={year} onChange={e=>setPage(Math.max(minPage,Math.min(maxPage,Number(e.target.value)*12+month)))}>
            {Array.from({length:last-first+1},(_,i)=><option key={i}>{last-i}</option>)}
          </select>
          <button type="button" aria-label="Next month" disabled={page>=maxPage} onClick={()=>setPage(page+1)}><ChevronRight/></button>
        </nav>
        <div className="birth-days">
          {'Su Mo Tu We Th Fr Sa'.split(' ').map(day=><small key={day}>{day}</small>)}
          {Array.from({length:new Date(year,month+1,0).getDate()},(_,i)=>{
            const date = year+'-'+pad(month+1)+'-'+pad(i+1)
            const age = ageOn(date,eventDate)
            return <button type="button" key={date} aria-label={date} aria-pressed={date===value}
              style={i===0?{gridColumnStart:new Date(year,month,1).getDay()+1}:undefined}
              disabled={age===null || (adult ? age<18 || age>110 : age<3 || age>=18)}
              onClick={()=>{onChange(date);close()}}>{i+1}</button>
          })}
        </div>
        <div className="birth-note">{adult?'18–110':'3–17'} years on event day
          <button type="button" onClick={()=>{onChange('');close()}}>Clear</button>
        </div>
      </div>
    </dialog>
  </div>
}
