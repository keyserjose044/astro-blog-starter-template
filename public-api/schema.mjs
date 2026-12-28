export function check(ok) {
  if (!ok) throw new Error('Invalid public archive input')
}
export function date(s) {
  return typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s)
}
function keys(obj, allowed) {
  check(obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).every(k => allowed.includes(k)))
}
const label = value => typeof value === 'string' && value.length <= 180 &&
  !/[<>@\x00-\x1f]/.test(value)
const fields = {
  sleep: ['hours','napHours','category'],
  weather: ['highF','lowF','flags'],
  food: ['breakfastType','lunchType','dinnerType'],
  diary: ['words'],
  work: ['hours','category'],
  hobbies: ['bibleChapter','dictionaryPage','languageMinutes','runningMiles',
    'treadmillMinutes','treadmillMiles','totalDistanceMiles','guitarMinutes','danceMinutes'],
  audiobook: ['title','started','timestamp','minutes']
}
export function project(row, year) {
  keys(row, ['schemaVersion','date','day','status','dayEvent','public',...Object.keys(fields)])
  check(date(row.date) && +row.date.slice(0,4) === year)
  check(['partial','complete'].includes(row.status))
  check(row.day === null || /^[A-Za-z]{1,9}$/.test(String(row.day)) && typeof row.day === 'string')
  check([null,'unclassified','positive','negative'].includes(row.dayEvent))
  check(row.schemaVersion === null || Number.isSafeInteger(row.schemaVersion))
  // Never persist optional prose, meal descriptions or clock times.
  if (row.public != null) keys(row.public,['summary','workDescription','breakfast','lunch','dinner','sleepTime','wakeTime'])
  const {schemaVersion,day,status,dayEvent} = row
  const result = {schemaVersion,date:row.date,day,status,dayEvent}
  for (const [group,names] of Object.entries(fields)) {
    keys(row[group],names)
    result[group] = {}
    for (const key of names) {
      const value = row[group][key]
      if (key === 'flags') check(Array.isArray(value) && value.length <= 20 && value.every(label))
      else if (key === 'started') check(typeof value === 'boolean')
      else if (['category','breakfastType','lunchType','dinnerType','title','timestamp','bibleChapter'].includes(key))
        check(value === null || label(value))
      else check(value === null || Number.isFinite(value))
      result[group][key] = value
    }
  }
  return result
}
export function metadata(m) {
  const {schemaVersion,availableYears,dataThrough,latestCompleteDate,timeZone,updatedAt,recordCount,supportedMetrics} = m
  check(Array.isArray(availableYears) && availableYears.length > 0 && availableYears.length <= 50 &&
    new Set(availableYears).size === availableYears.length &&
    availableYears.every(y=>Number.isInteger(y) && y>=2022 && y<=2099))
  check(date(dataThrough) && (latestCompleteDate === null || date(latestCompleteDate) && latestCompleteDate <= dataThrough))
  check(timeZone === 'America/Chicago' && Number.isSafeInteger(recordCount) && recordCount > 0)
  check(updatedAt === null || typeof updatedAt === 'string' && /^[0-9T:.Z+ -]+$/.test(updatedAt) && Number.isFinite(Date.parse(updatedAt)))
  check(schemaVersion === null || Number.isSafeInteger(schemaVersion))
  check(Array.isArray(supportedMetrics) && supportedMetrics.every(s=>typeof s==='string' && /^[a-zA-Z0-9_-]{1,48}$/.test(s)))
  return {schemaVersion,availableYears,dataThrough,latestCompleteDate,timeZone,updatedAt,recordCount,
    supportedMetrics,supportedViews:['meta','year','day','same-date','lifetime']}
}
