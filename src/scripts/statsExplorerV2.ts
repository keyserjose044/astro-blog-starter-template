import { getDailyMeta, getYears } from '../utils/dailyData';
import {
  METRICS, YEAR_COLORS, iso, fmt, prettyDate, shortDate, waitFor, setText, sum, average,
  calendarBounds, seriesFor, measured, rollingBest, streaks,
  drawTimeline, drawHeatmap, lifetimeReference,
} from './statsExplorerV2Core';
import type { MetricKey, ViewKey, RangeKey, Series, Point } from './statsExplorerV2Core';

import { activityViews, mountActivityViews, type ActivityView } from './statsActivityViews';

async function init(){
  const section=await waitFor('#graphs');
  if(!section||section.querySelector('.stats-explorer-v2'))return;
  const status=document.createElement('p');
  status.className='sev2-status';
  status.textContent='Loading activities…';
  section.append(status);
  try{
    const meta=await getDailyMeta();
    const records=await getYears(meta.availableYears);
    status.remove();
    const old=section.querySelector('.canonical-explorer');
    const shell=document.createElement('div');
    shell.className='stats-explorer-v2';
    shell.innerHTML=`
      <div class="sev2-toolbar">
        <div class="sev2-toolbar-head">
          <div class="sev2-mobile-title">Activity Explorer</div>
          <span class="sev2-label">Metric</span>
          <button type="button" class="sev2-reset" data-sev2-reset aria-label="Reset timeline to defaults"><span aria-hidden="true">↺</span> Reset</button>
        </div>
        <div class="sev2-metrics" role="group" aria-label="Activity">${Object.values(METRICS).map((metric,index)=>`<button class="sev2-button ${index===0?'is-active':''}" data-sev2-metric="${metric.key}" aria-label="${metric.label}" title="${metric.label}" aria-pressed="${index===0}"><span aria-hidden="true">${metric.icon}</span><span class="sev2-metric-name">${metric.label}</span></button>`).join('')}</div>
        <div class="sev2-tabs" role="group" aria-label="Activity view">
          ${Object.entries(activityViews).map(([key,label]) => `<button type="button" data-activity-view="${key}">${label}</button>`).join('')}
        </div>
        <div class="sev2-controls">
          <div><span class="sev2-label">View</span><div class="sev2-views">${['daily','weekly','monthly','cumulative'].map((view,index)=>`<button class="sev2-button ${index===2?'is-active':''}" data-sev2-view="${view}" aria-pressed="${index===2}">${view[0].toUpperCase()+view.slice(1)}</button>`).join('')}</div></div>
          <select class="sev2-interval" aria-label="Chart interval">
            <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="cumulative">Cumulative</option>
          </select>
          <label class="sev2-field"><span class="sev2-control-name">Period</span><select data-sev2-range aria-label="Period"><option value="year">Calendar year</option><option value="ytd">Year to date</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="lifetime">Lifetime</option><option value="custom">Custom range</option></select></label>
          <label class="sev2-field"><span class="sev2-control-name">Year</span><select data-sev2-year aria-label="Year">${meta.availableYears.slice().reverse().map(year=>`<option value="${year}">${year}</option>`).join('')}</select></label>
          <label class="sev2-field sev2-overlay"><span>Compare</span><select data-sev2-compare><option value="">None</option><option value="prior">Prior year</option><option value="all">All years</option>${meta.availableYears.slice().reverse().map(year=>`<option value="${year}">${year}</option>`).join('')}</select></label>
          <label class="sev2-field sev2-overlay"><span>Reference</span><select data-sev2-reference><option value="none">None</option><option value="period">Period average</option><option value="lifetime">Lifetime average</option></select></label>
        </div>
        <div class="sev2-custom" data-sev2-custom><label class="sev2-field">Start date<input type="date" data-sev2-start></label><label class="sev2-field">End date<input type="date" data-sev2-end></label></div>
        <div data-sev2-chart-style role="group" aria-label="Daily chart style">
          <button class="sev2-button" type="button" data-sev2-style="timeline">Line</button>
          <button class="sev2-button" type="button" data-sev2-style="heatmap">Heatmap</button>
        </div>
      </div>
      <div class="sev2-utility">
        <button type="button" class="sev2-more-stats" aria-expanded="false">More stats</button>
        <button type="button" class="sev2-guide" aria-expanded="false">ⓘ Chart guide</button>
      </div>
      <div class="sev2-pattern" aria-live="polite"></div>
      <div class="sev2-summary"><article><span data-sev2-primary-label>Selected total</span><strong data-sev2-total>—</strong></article><article><span>Average interval</span><strong data-sev2-average>—</strong></article><article><span>Peak interval</span><strong data-sev2-peak>—</strong></article><article><span data-sev2-active-label>Active / measured</span><strong data-sev2-active>—</strong></article></div>
      <div class="sev2-chart-panel"><div class="sev2-chart-head"><div><strong data-sev2-title>Archive chart</strong><span data-sev2-subtitle></span></div><span data-sev2-unit></span><strong class="sev2-mobile-total"></strong></div><div class="sev2-chart" data-sev2-chart></div><p class="sev2-chart-hint" data-sev2-chart-hint></p><div class="sev2-series-legend" data-sev2-series></div></div>
      <div class="sev2-insights"><article><span data-sev2-current-label>Current active streak</span><strong data-sev2-current>—</strong></article><article><span data-sev2-longest-label>Longest active streak</span><strong data-sev2-longest>—</strong></article><article><span data-sev2-best7-label>Best 7-day window</span><strong data-sev2-best7>—</strong></article><article><span data-sev2-best30-label>Best 30-day window</span><strong data-sev2-best30>—</strong></article></div>
      <div class="sev2-footer"><div class="sev2-legend"><span><i class="sev2-swatch" style="--swatch:#cbd5e1"></i>Before tracking</span><span><i class="sev2-swatch" style="--swatch:#e2e8f0"></i>Missing</span><span><i class="sev2-swatch" style="--swatch:#94a3b8"></i>Recorded zero</span><span><i class="sev2-swatch" style="--swatch:#f59e0b"></i>Partial day/period</span><span><i class="sev2-swatch" style="--swatch:#f1f5f9"></i>Future</span></div><div data-sev2-coverage></div><details class="sev2-details"><summary>How to read this graph</summary><p>Weekly and monthly charts total activities and average sleep. Cumulative charts show a running total or a running average. Compare overlays years for Year and YTD. Reference shows the average for the selected period or the full archive, using the current interval. Recorded zeros count. Missing days and dates before tracking began are excluded.</p></details></div>`;
    old?.after(shell);
    if(!old)section.append(shell);

    const params=new URL(location.href).searchParams;
    let metricKey=(params.get('metric') as MetricKey)||'guitar';
    if(params.get('metric')==='audiobooks')metricKey='audiobook';
    if(!Object.hasOwn(METRICS, metricKey))metricKey='guitar';
    const mobile = window.matchMedia('(max-width:767px)');
    const interval = shell.querySelector<HTMLSelectElement>('.sev2-interval')!;
    const renderActivity = mountActivityViews(shell, records, meta);
    const requested = params.get('activityView') as ActivityView;
    let activity: ActivityView = Object.hasOwn(activityViews, requested) ? requested :
      location.hash === '#patterns' ? 'changes' : 'timeline';
    let view=(params.get('view') as ViewKey)||'monthly';
    if(!['daily','weekly','monthly','cumulative'].includes(view))view='monthly';
    let range=(params.get('range') as RangeKey)||'year';
    if(!['year','ytd','30','90','lifetime','custom'].includes(range))range='year';
    let style=params.get('chart')==='heatmap'?'heatmap':'timeline';

    const yearSelect=shell.querySelector('[data-sev2-year]') as HTMLSelectElement;
    const rangeSelect=shell.querySelector('[data-sev2-range]') as HTMLSelectElement;
    const compareSelect=shell.querySelector('[data-sev2-compare]') as HTMLSelectElement;
    const referenceSelect=shell.querySelector('[data-sev2-reference]') as HTMLSelectElement;
    const startInput=shell.querySelector('[data-sev2-start]') as HTMLInputElement;
    const endInput=shell.querySelector('[data-sev2-end]') as HTMLInputElement;
    const custom=shell.querySelector('[data-sev2-custom]') as HTMLElement;
    const chartHost=shell.querySelector('[data-sev2-chart]') as HTMLElement;
    const latestYear=Number((meta.latestCompleteDate||meta.dataThrough||'').slice(0,4))||meta.availableYears.at(-1)!;
    yearSelect.value=meta.availableYears.includes(Number(params.get('year')))?String(params.get('year')):String(latestYear);
    rangeSelect.value=range;
    compareSelect.value=params.get('compare')||'';
    referenceSelect.value=params.get('ref')||'none';
    const first=`${Math.min(...meta.availableYears)}-01-01`;
    const last=meta.dataThrough||iso(new Date());
    startInput.min=first;startInput.max=last;endInput.min=first;endInput.max=last;
    startInput.value=params.get('start')||first;endInput.value=params.get('end')||last;

    const rangeNames = Array.from(rangeSelect.options, option => option.text);
    const compactNames = ['Year', 'YTD', '30 days', '90 days', 'Lifetime', 'Custom'];
    // Keep the user's selections when a different range or chart temporarily disables them.
    let comparisonChoice = compareSelect.value;
    let referenceChoice = referenceSelect.value;
    const updateButtons=()=>{
      Array.from(rangeSelect.options).forEach((option, i) => {
        option.text = mobile.matches ? compactNames[i] : rangeNames[i];
      });
      interval.value = view;
      renderActivity(mobile.matches ? activity : 'timeline', METRICS[metricKey]);
      shell.querySelectorAll<HTMLElement>('[data-sev2-metric]').forEach(button=>{const active=button.dataset.sev2Metric===metricKey;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});
      shell.querySelectorAll<HTMLElement>('[data-sev2-view]').forEach(button=>{const active=button.dataset.sev2View===view;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});
      custom.classList.toggle('is-visible',range==='custom');
      const comparable=['year','ytd'].includes(range);
      yearSelect.disabled = !comparable;
      compareSelect.disabled = !comparable || meta.availableYears.length < 2;
      compareSelect.options[0].text = !comparable ? 'Year or YTD only' : 'None';
      for (const option of Array.from(compareSelect.options)) {
        option.disabled = option.value === yearSelect.value ||
          (option.value === 'prior' && !meta.availableYears.includes(Number(yearSelect.value) - 1));
      }
      compareSelect.value = comparisonChoice;
      if (compareSelect.disabled || !compareSelect.value || compareSelect.selectedOptions[0]?.disabled) {
        compareSelect.value = '';
      }
      const heatmapAllowed = view === 'daily' && comparable && !compareSelect.value;
      if (!heatmapAllowed) style = 'timeline';
      shell.querySelector<HTMLElement>('[data-sev2-chart-style]')!.hidden = !heatmapAllowed;
      shell.querySelectorAll<HTMLButtonElement>('[data-sev2-style]').forEach(button => {
        const active = button.dataset.sev2Style === style;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      referenceSelect.disabled = view === 'cumulative' || style === 'heatmap';
      referenceSelect.options[0].text = referenceSelect.disabled ? 'Unavailable' : 'None';
      referenceSelect.value = referenceChoice;
      if (referenceSelect.disabled || !referenceSelect.value) referenceSelect.value = 'none';
      compareSelect.classList.toggle('is-active', !!compareSelect.value);
      referenceSelect.classList.toggle('is-active', referenceSelect.value !== 'none');
    };

    const render=()=>{
      updateButtons();
      const metric=METRICS[metricKey];
      const year=Number(yearSelect.value);
      const url=new URL(location.href);
      url.searchParams.set('metric',metricKey);
      if (mobile.matches && activity !== 'timeline') {
        url.searchParams.set('activityView', activity);
        history.replaceState({},'',url);
        return;
      }
      if (mobile.matches) url.searchParams.delete('activityView');
      const bounds=calendarBounds(year,range,metric,meta,startInput.value,endInput.value);
      if(bounds.start>bounds.end){const swap=bounds.start;bounds.start=bounds.end;bounds.end=swap;}
      let years:number[]=[year];
      if(!compareSelect.disabled&&compareSelect.value==='all')years=meta.availableYears.slice().sort((a,b)=>a-b);
      else if(!compareSelect.disabled&&compareSelect.value==='prior'&&meta.availableYears.includes(year-1))years=[year,year-1];
      else if(!compareSelect.disabled&&Number(compareSelect.value)&&Number(compareSelect.value)!==year)years=[year,Number(compareSelect.value)];
      const comparison=years.length>1;
      const series:Series[]=years.map((itemYear,index)=>{
        let itemBounds=bounds;
        if(comparison){const mode=range==='ytd'?'ytd':'year';itemBounds=calendarBounds(itemYear,mode,metric,meta,startInput.value,endInput.value);}
        return{year:itemYear,color:itemYear===year?'#2563eb':YEAR_COLORS[(index+1)%YEAR_COLORS.length],selected:itemYear===year,dashed:itemYear!==year&&years.length===2,points:seriesFor(records,metric,view,itemBounds,meta)};
      });
      const selected=series.find(item=>item.selected)??series[0];
      const selectedMeasured=measured(selected.points);
      const selectedRaw=selectedMeasured
        .flatMap(point=>point.records)
        .map(metric.value)
        .filter((value):value is number=>value!==null&&Number.isFinite(value));
      const total=view==='cumulative'
        ?[...selectedMeasured].reverse()[0]?.value??null
        :metric.aggregate==='average'
          ?average(selectedRaw)
          :selectedMeasured.length?sum(selectedMeasured.map(point=>point.value)):null;
      const mean=average(selectedMeasured.map(point=>point.value));
      const peak=selectedMeasured.reduce<Point|null>((winner,point)=>!winner||(point.value??-Infinity)>(winner.value??-Infinity)?point:winner,null);
      setText(shell,'[data-sev2-primary-label]',metric.aggregate==='average'?(view==='cumulative'?'Running average':'Selected average'):'Selected total');
      setText(shell,'[data-sev2-active-label]',metric.aggregate==='average'?'Measured intervals':'Active / measured');
      setText(shell,'[data-sev2-current-label]',metric.aggregate==='average'?'Current recorded streak':'Current active streak');
      setText(shell,'[data-sev2-longest-label]',metric.aggregate==='average'?'Longest recorded streak':'Longest active streak');
      setText(shell,'[data-sev2-best7-label]',metric.aggregate==='average'?'Best 7-day average':'Best 7-day window');
      setText(shell,'[data-sev2-best30-label]',metric.aggregate==='average'?'Best 30-day average':'Best 30-day window');
      setText(shell,'[data-sev2-total]',`${fmt(total,metric.digits)} ${metric.unit}`);
      setText(shell,'[data-sev2-average]',`${fmt(mean,metric.digits)} ${metric.unit}`);
      setText(shell,'[data-sev2-peak]',peak?`${peak.label} · ${fmt(peak.value,metric.digits)} ${metric.unit}`:'No data');
      setText(shell,'[data-sev2-active]',metric.aggregate==='average'?`${selectedMeasured.length}`:`${selectedMeasured.filter(point=>(point.value??0)>0).length} / ${selectedMeasured.length}`);
      setText(shell,'[data-sev2-title]',`${metric.icon} ${metric.label} · ${range==='year'||range==='ytd'?year:'selected range'}`);
      const period = range === 'year' ? String(year) : range === 'ytd' ? year+' YTD' :
        range === 'lifetime' ? 'Lifetime' : range === 'custom' ? 'Custom' : `Last ${range} days`;
      setText(shell,'.sev2-mobile-total',total === null ? '—' : `${fmt(total,metric.digits)} ${metric.unit}`);
      if (mobile.matches) setText(shell,'[data-sev2-title]',`${metric.icon} ${metric.label} · ${period}`);
      setText(shell,'[data-sev2-subtitle]',`${view[0].toUpperCase()+view.slice(1)} values · ${prettyDate(bounds.start)}–${prettyDate(bounds.end)}`);
      setText(shell,'[data-sev2-unit]',metric.unit);
      setText(shell,'[data-sev2-coverage]',`Tracked since ${prettyDate(metric.start)}. Public daily coverage currently begins ${prettyDate(first)}; dates before that may require a historical baseline.`);

      const daily=seriesFor(records,metric,'daily',bounds,meta);
      const streak=streaks(daily);
      const best7=rollingBest(daily,7,metric),best30=rollingBest(daily,30,metric);
      setText(shell,'[data-sev2-current]',`${streak.current} day${streak.current===1?'':'s'}`);
      setText(shell,'[data-sev2-longest]',`${streak.longest} day${streak.longest===1?'':'s'}`);
      setText(shell,'[data-sev2-best7]',best7.value===null?'No data':`${fmt(best7.value,metric.digits)} ${metric.unit}${best7.start?` · ${shortDate(best7.start)}`:''}`);
      setText(shell,'[data-sev2-best30]',best30.value===null?'No data':`${fmt(best30.value,metric.digits)} ${metric.unit}${best30.start?` · ${shortDate(best30.start)}`:''}`);

      let reference:number|null=null,referenceLabel='';
      if(referenceSelect.value==='period'){reference=mean;referenceLabel=`Period avg ${fmt(reference,metric.digits)}`;}
      else if(referenceSelect.value==='lifetime'){reference=lifetimeReference(records,metric,view,meta);referenceLabel=`Lifetime avg ${fmt(reference,metric.digits)}`;}
      if(style==='heatmap')drawHeatmap(chartHost,daily,metric,year);
      else drawTimeline(chartHost,series,metric,view,reference,referenceLabel);
      const needsSwipe=mobile.matches&&!chartHost.classList.contains('is-mobile-fit')&&chartHost.scrollWidth>chartHost.clientWidth;
      chartHost.scrollLeft=needsSwipe?chartHost.scrollWidth-chartHost.clientWidth:0;
      setText(shell,'[data-sev2-chart-hint]',needsSwipe?'Swipe chart to see earlier dates.':'');
      const legend=shell.querySelector('[data-sev2-series]');
      if (legend) {
        const keys = comparison ? series.map(item =>
          `<span${item.selected ? ' aria-current="true"' : ''}><i class="sev2-swatch" style="--swatch:${item.color}"></i>${item.year}</span>`
        ) : [];
        if (reference !== null) {
          keys.push(`<span><i class="sev2-reference-key"></i>${referenceLabel}</span>`);
        }
        legend.innerHTML = keys.join('');
      }
      url.searchParams.set('view',view);url.searchParams.set('range',range);url.searchParams.set('year',String(year));url.searchParams.set('chart',style);
      if(compareSelect.value&&!compareSelect.disabled)url.searchParams.set('compare',compareSelect.value);else url.searchParams.delete('compare');
      if(referenceSelect.value!=='none')url.searchParams.set('ref',referenceSelect.value);else url.searchParams.delete('ref');
      if(range==='custom'){url.searchParams.set('start',startInput.value);url.searchParams.set('end',endInput.value);}else{url.searchParams.delete('start');url.searchParams.delete('end');}
      history.replaceState({},'',url);
    };

    const guide = shell.querySelector<HTMLDetailsElement>('.sev2-details')!;
    const guideButton = shell.querySelector<HTMLButtonElement>('.sev2-guide')!;
    const statsButton = shell.querySelector<HTMLButtonElement>('.sev2-more-stats')!;
    guide.addEventListener('toggle', () => guideButton.setAttribute('aria-expanded', String(guide.open)));
    guideButton.addEventListener('click', () => {
      if (shell.classList.contains('show-stats')) statsButton.click();
      guide.open = !guide.open;
    });
    statsButton?.addEventListener('click', (event) => {
      const button = event.currentTarget as HTMLButtonElement;
      guide.open = false;
      const open = shell.classList.toggle('show-stats');
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? 'Fewer stats' : 'More stats';
    });
    shell.querySelectorAll<HTMLElement>('[data-sev2-metric]').forEach(button=>button.addEventListener('click',()=>{metricKey=button.dataset.sev2Metric as MetricKey;render();}));
    shell.querySelectorAll<HTMLElement>('[data-sev2-view]').forEach(button=>button.addEventListener('click',()=>{view=button.dataset.sev2View as ViewKey;render();}));
    shell.querySelectorAll<HTMLElement>('[data-sev2-style]').forEach(button=>button.addEventListener('click',()=>{style=button.dataset.sev2Style==='heatmap'?'heatmap':'timeline';render();}));
    rangeSelect.addEventListener('change',()=>{range=rangeSelect.value as RangeKey;render();});
    compareSelect.addEventListener('change', () => { comparisonChoice = compareSelect.value; render(); });
    referenceSelect.addEventListener('change', () => { referenceChoice = referenceSelect.value; render(); });
    [yearSelect,startInput,endInput].forEach(control=>control.addEventListener('change',render));
    shell.querySelector('[data-sev2-reset]')?.addEventListener('click',()=>{metricKey='guitar';view='monthly';range='year';style='timeline';yearSelect.value=String(latestYear);rangeSelect.value='year';comparisonChoice='';referenceChoice='none';startInput.value=first;endInput.value=last;render();});
    interval.addEventListener('change', () => { view = interval.value as ViewKey; render(); });
    shell.querySelectorAll<HTMLButtonElement>('[data-activity-view]').forEach(button => {
      button.addEventListener('click', () => {
        activity = button.dataset.activityView as ActivityView;
        if (location.hash === '#patterns') history.replaceState({}, '', '#graphs');
        render();
      });
    });
    mobile.addEventListener('change',render);
    window.addEventListener('hashchange', () => {
      if (!mobile.matches || !['#patterns', '#graphs'].includes(location.hash)) return;
      activity = location.hash === '#patterns' ? 'changes' : 'timeline';
      render();
      section.scrollIntoView();
    });
    render();
    section.classList.add('has-activity-views');
    if (mobile.matches && location.hash === '#patterns') section.scrollIntoView();
  }catch(error){
    if (!status.isConnected) section.append(status);
    status.textContent=error instanceof Error?error.message:'The archive explorer could not load.';
  }
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else void init();
