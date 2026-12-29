// Fixed public Year Explorer readings, Jan 2023 to Dec 27, 2026.
// /years/?year=YYYY&metric=sleep | guitar | audio | miles
// Each row is one month: mean nightly sleep (h:mm), total guitar and
// audiobook time (h:mm), distance in miles. Keep the displayed precision.
const readings = [
  ['7:05','0:00','0:00',14], ['7:16','0:00','8:51',70.5],
  ['6:50','0:00','19:38',43], ['7:16','0:00','15:14',17.5],
  ['7:18','0:00','20:16',26], ['7:02','0:00','26:26',24.5],
  ['7:03','0:00','39:39',77.67], ['7:32','0:00','38:24',69.17],
  ['7:33','1:00','37:28',75.17], ['7:47','9:50','42:30',121.43],
  ['7:47','5:10','40:25',23.33], ['7:30','6:55','47:42',9.67],
  // 2024
  ['6:44','3:50','27:52',0], ['7:59','4:50','60:39',39],
  ['7:13','6:00','61:21',60], ['7:39','8:40','59:08',37],
  ['7:38','5:10','46:16',6], ['7:59','25:50','90:05',67],
  ['7:51','46:15','122:59',53], ['7:16','10:25','97:45',6],
  ['7:52','26:00','73:34',21], ['7:45','30:50','126:06',18],
  ['7:48','18:15','122:48',18], ['7:49','7:20','113:40',18],
  // 2025
  ['6:43','4:15','71:03',15], ['7:31','9:05','65:41',6],
  ['7:30','5:55','85:53',21], ['6:50','11:35','58:09',21],
  ['7:50','10:05','66:47',39.83], ['7:20','4:50','83:30',4.33],
  ['6:57','6:50','49:33',30.17], ['7:33','28:05','66:01',15.83],
  ['7:53','60:05','40:05',20.33], ['7:50','37:35','70:49',7.83],
  ['7:39','20:45','50:07',7.83], ['7:02','7:55','46:57',1],
  // 2026
  ['6:56','6:50','33:14',24], ['7:08','11:10','38:13',4.5],
  ['5:48','19:10','55:12',31.43], ['6:07','48:00','24:43',47.6],
  ['7:41','55:40','38:46',29.87], ['7:12','34:30','53:44',17.33],
  ['7:41','17:30','53:55',41.5], ['7:16','17:55','54:28',75.33],
  ['7:00','29:40','44:30',36.33], ['7:09','32:25','36:15',94.17],
  ['6:42','54:45','35:51',108], ['6:52','17:45','36:22',43]
] as const;

function minutes(time: string) {
  const [h,m] = time.split(':').map(Number);
  return h*60+m;
}
export const months = readings.map(([sleep,guitar,audio,miles],i)=>{
  const year = 2023+Math.floor(i/12);
  const month = i%12+1;
  const id = year+'-'+String(month).padStart(2,'0');
  const days = id==='2026-12' ? 27 : new Date(Date.UTC(year,month,0)).getUTCDate();
  const label = new Date(id+'-01T00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
  return {id,days,label,sleep:minutes(sleep),guitar:minutes(guitar),audio:minutes(audio),miles};
});
export const duration = (minutes:number) => Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m';
export const archive = (id:string,key:string) => '/months/?month='+id+'&metric='+key;
export const day = (date:string) => '/stats/?date='+date+'#daily';
