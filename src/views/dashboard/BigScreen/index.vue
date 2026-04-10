<template>
  <div ref="screenRoot" class="big-screen-outer">
    <div class="big-screen-center">
      <div
        class="big-screen-stage"
        :style="stageStyle"
      >
        <header class="bs-header">
          <div class="bs-header__side bs-header__deco" />
          <div class="bs-header__title">
            <span class="bs-header__badge">WMS / WCS</span>
            <h1>智能仓储运营可视化大屏</h1>
            <p class="bs-header__sub">
              数据来自库存、流水、库位与堆垛调度 · {{ serverTimeText }}
            </p>
          </div>
          <div class="bs-header__side bs-header__actions">
            <span class="bs-clock">{{ clockText }}</span>
            <span class="bs-updated">数据刷新 {{ dataTime }}</span>
            <a-button
              v-if="screenfullOk"
              type="primary"
              ghost
              class="bs-fs-btn"
              @click="toggleFullscreen"
            >
              {{ isFullscreen ? '退出全屏' : '全屏' }}
            </a-button>
            <a-button class="bs-back-btn" @click="goBack">返回系统</a-button>
          </div>
        </header>

        <section class="bs-kpi">
          <div v-for="item in kpiList" :key="item.key" class="bs-kpi-card">
            <div class="bs-kpi-card__label">{{ item.label }}</div>
            <div class="bs-kpi-card__value">
              <span class="num">{{ item.value }}</span>
              <span v-if="item.unit" class="unit">{{ item.unit }}</span>
            </div>
            <div class="bs-kpi-card__trend" :class="item.trendClass">
              {{ item.trendText }}
            </div>
          </div>
        </section>

        <section class="bs-main">
          <div class="bs-main__left">
            <div class="bs-panel bs-panel--chart">
              <div class="bs-panel__head bs-panel__head--flow">
                <span class="bs-panel__title">{{ flowChartTitle }}</span>
                <a-radio-group
                  v-model="flowPeriod"
                  size="small"
                  class="bs-flow-tabs"
                  @change="updateFlowChart"
                >
                  <a-radio-button value="today">今日</a-radio-button>
                  <a-radio-button value="day">按日</a-radio-button>
                  <a-radio-button value="week">按周</a-radio-button>
                  <a-radio-button value="month">按月</a-radio-button>
                </a-radio-group>
              </div>
              <div ref="chartHourly" class="bs-chart bs-chart--flow" />
            </div>
            <div class="bs-panel bs-panel--gauge">
              <div class="bs-panel__head">
                <span class="bs-panel__title">库位占用率</span>
              </div>
              <div ref="chartGauge" class="bs-chart bs-chart--gauge" />
              <div class="bs-gauge-legend">
                <div><em class="dot used" />已用 {{ gaugeDetail.used }}</div>
                <div><em class="dot free" />空闲 {{ gaugeDetail.free }}</div>
              </div>
            </div>
          </div>

          <div class="bs-panel bs-panel--visual">
            <a-tabs
              v-model="visualTab"
              class="bs-visual-tabs"
              :animated="false"
              @change="onVisualTabChange"
            >
              <a-tab-pane key="asrs" tab="立体库·堆垛机" :force-render="true">
                <div class="bs-tab-pane-inner">
                  <asrs-svg-panel :visual="asrsVisual" :hud="stackerHud" />
                </div>
              </a-tab-pane>
              <a-tab-pane key="wall" tab="播种墙格口" :force-render="true">
                <div class="bs-tab-pane-inner bs-tab-pane-inner--wall">
                  <sowing-wall-panel :data="sowingWall" />
                </div>
              </a-tab-pane>
            </a-tabs>
          </div>

          <div class="bs-panel bs-panel--alerts">
            <div class="bs-panel__head">
              <span class="bs-panel__title">告警与事件</span>
              <span class="bs-panel__tag">{{ alerts.length }} 条</span>
            </div>
            <div class="bs-alert-list">
              <a-empty
                v-if="!alerts.length"
                class="bs-alert-empty"
                description="暂无告警"
              />
              <div
                v-for="(a, i) in alerts"
                v-else
                :key="i"
                class="bs-alert-item"
                :class="'lv-' + a.level"
              >
                <span class="time">{{ a.time }}</span>
                <span class="msg">{{ a.message }}</span>
              </div>
            </div>
          </div>
        </section>

        <section class="bs-bottom">
          <div class="bs-panel bs-panel--wide">
            <div class="bs-panel__head">
              <span class="bs-panel__title">分区在库数量</span>
            </div>
            <div ref="chartZone" class="bs-chart bs-chart--zone" />
          </div>
          <div class="bs-panel bs-panel--devices">
            <div class="bs-panel__head">
              <span class="bs-panel__title">堆垛队列分布</span>
            </div>
            <div ref="chartDevice" class="bs-chart bs-chart--device" />
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import screenfull from 'screenfull'
import moment from 'moment'
import { wcsWarehouseScreenData } from '@/api/modular/wcs/WcsWarehouseScreen'
import AsrsSvgPanel from './AsrsSvgPanel.vue'
import SowingWallPanel from './SowingWallPanel.vue'

const THEME = {
  text: '#8da4bf',
  textDim: '#5c6f89',
  line: 'rgba(0, 212, 255, 0.35)',
  accent: '#00d4ff',
  accent2: '#3ecf8e',
  warn: '#ffb020',
  danger: '#ff5c5c'
}

function formatInt (n) {
  if (n == null || Number.isNaN(Number(n))) return '0'
  return Math.round(Number(n)).toLocaleString()
}

function formatQty (n) {
  if (n == null || Number.isNaN(Number(n))) return '0'
  const x = Number(n)
  if (Math.abs(x - Math.round(x)) < 1e-6) return Math.round(x).toLocaleString()
  return x.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

function trendText (pct) {
  if (pct == null || Number.isNaN(Number(pct))) return { text: '— 较昨日同时段', cls: 'up' }
  const p = Number(pct)
  if (Math.abs(p) < 0.05) return { text: '— 较昨日同时段', cls: 'up' }
  const arrow = p >= 0 ? '↑' : '↓'
  const cls = p >= 0 ? 'up' : 'down'
  return { text: `${arrow} ${Math.abs(p).toFixed(1)}% 较昨日同时段`, cls }
}

export default {
  name: 'WarehouseBigScreen',
  components: { AsrsSvgPanel, SowingWallPanel },
  data () {
    return {
      scale: 1,
      clockText: '',
      dataTime: '',
      serverTimeText: '',
      screenfullOk: screenfull.isEnabled,
      isFullscreen: false,
      kpiList: [],
      gaugeDetail: { used: 0, free: 0 },
      alerts: [],
      asrsVisual: null,
      stackerHud: {},
      sowingWall: null,
      charts: [],
      refreshTimer: null,
      clockTimer: null,
      fsCb: null,
      loadError: false,
      flowPeriod: 'today',
      hourlyData: [],
      flowDaily: [],
      flowWeekly: [],
      flowMonthly: [],
      visualTab: 'asrs'
    }
  },
  computed: {
    stageStyle () {
      return {
        transform: `scale(${this.scale})`,
        width: '1920px',
        height: '1080px'
      }
    },
    flowChartTitle () {
      const t = {
        today: '今日出入库（按小时）',
        day: '出入库（按日 · 近14天）',
        week: '出入库（按周 · 近8周）',
        month: '出入库（按月 · 近12月）'
      }
      return t[this.flowPeriod] || t.today
    }
  },
  mounted () {
    this.tickClock()
    this.clockTimer = setInterval(this.tickClock, 1000)
    this.updateDataTime()
    this.$nextTick(() => {
      this.initChartsShell()
      this.updateScale()
      this.fetchScreenData()
    })
    window.addEventListener('resize', this.updateScale, { passive: true })
    this.refreshTimer = setInterval(this.fetchScreenData, 30000)
    if (screenfull.isEnabled) {
      this.fsCb = () => {
        this.isFullscreen = screenfull.isFullscreen
      }
      screenfull.on('change', this.fsCb)
    }
  },
  beforeDestroy () {
    window.removeEventListener('resize', this.updateScale)
    clearInterval(this.clockTimer)
    clearInterval(this.refreshTimer)
    if (screenfull.isEnabled && this.fsCb) {
      screenfull.off('change', this.fsCb)
    }
    this.disposeCharts()
  },
  methods: {
    tickClock () {
      this.clockText = moment().format('YYYY-MM-DD HH:mm:ss')
    },
    updateDataTime () {
      this.dataTime = moment().format('HH:mm:ss')
    },
    updateScale () {
      const w = window.innerWidth / 1920
      const h = window.innerHeight / 1080
      this.scale = Math.min(w, h, 1.2)
      this.$nextTick(() => this.resizeCharts())
    },
    onVisualTabChange () {
      this.$nextTick(() => this.resizeCharts())
    },
    /** 统一 camelCase / PascalCase，并在有 ports 时强制 hasData，避免 Tab 内组件高度为 0 时看起来像未对接 */
    normalizeSowingWallPayload (raw) {
      if (raw == null || typeof raw !== 'object') return null
      const ports = Array.isArray(raw.ports) ? raw.ports : (Array.isArray(raw.Ports) ? raw.Ports : [])
      const hasExplicit = raw.hasData === true || raw.HasData === true
      const summary = raw.summary || raw.Summary || {}
      return {
        ...raw,
        hasData: hasExplicit || ports.length > 0,
        ports,
        summary,
        putWallNo: raw.putWallNo != null ? raw.putWallNo : raw.PutWallNo
      }
    },
    goBack () {
      if (this.$router) {
        this.$router.push('/welcome')
      }
    },
    toggleFullscreen () {
      if (!screenfull.isEnabled) return
      const el = this.$refs.screenRoot
      if (!el) return
      screenfull.toggle(el)
    },
    disposeCharts () {
      this.charts.forEach(c => {
        try {
          c.dispose()
        } catch (e) {}
      })
      this.charts = []
    },
    resizeCharts () {
      this.charts.forEach(c => {
        try {
          c.resize()
        } catch (e) {}
      })
    },
    updateFlowChart () {
      const hourly = this.charts[0]
      if (!hourly) return

      const normSeries = (list) => {
        if (!Array.isArray(list) || !list.length) return { cats: [], ins: [], outs: [] }
        return {
          cats: list.map(x => x.label || x.Label || ''),
          ins: list.map(x => {
            const v = x.inQty != null ? x.inQty : x.InQty
            return Number(v != null ? v : 0)
          }),
          outs: list.map(x => {
            const v = x.outQty != null ? x.outQty : x.OutQty
            return Number(v != null ? v : 0)
          })
        }
      }

      let cats = []
      let ins = []
      let outs = []

      if (this.flowPeriod === 'today') {
        const hList = this.hourlyData || []
        cats = hList.map(x => {
          const h = x.hour != null ? x.hour : x.Hour
          return `${String(h).padStart(2, '0')}:00`
        })
        ins = hList.map(x => {
          const v = x.inQty != null ? x.inQty : x.InQty
          return Number(v != null ? v : 0)
        })
        outs = hList.map(x => {
          const v = x.outQty != null ? x.outQty : x.OutQty
          return Number(v != null ? v : 0)
        })
      } else if (this.flowPeriod === 'day') {
        const r = normSeries(this.flowDaily)
        cats = r.cats; ins = r.ins; outs = r.outs
      } else if (this.flowPeriod === 'week') {
        const r = normSeries(this.flowWeekly)
        cats = r.cats; ins = r.ins; outs = r.outs
      } else if (this.flowPeriod === 'month') {
        const r = normSeries(this.flowMonthly)
        cats = r.cats; ins = r.ins; outs = r.outs
      }

      hourly.setOption({
        backgroundColor: 'transparent',
        legend: {
          data: ['入库', '出库'],
          textStyle: { color: THEME.text },
          top: 4,
          right: 16
        },
        grid: { left: 48, right: 24, top: 40, bottom: 36 },
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(11,18,32,0.92)',
          borderColor: THEME.line,
          textStyle: { color: '#cfe4ff' }
        },
        xAxis: {
          type: 'category',
          data: cats,
          axisLine: { lineStyle: { color: THEME.textDim } },
          axisLabel: { color: THEME.text, fontSize: 11, rotate: this.flowPeriod === 'month' ? 32 : 0 }
        },
        yAxis: {
          type: 'value',
          splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } },
          axisLabel: { color: THEME.text }
        },
        series: [
          {
            name: '入库',
            type: 'line',
            smooth: true,
            symbol: 'circle',
            symbolSize: 5,
            lineStyle: { width: 2, color: THEME.accent2 },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(62, 207, 142, 0.28)' },
                { offset: 1, color: 'rgba(62, 207, 142, 0.02)' }
              ])
            },
            data: ins
          },
          {
            name: '出库',
            type: 'line',
            smooth: true,
            symbol: 'circle',
            symbolSize: 5,
            lineStyle: { width: 2, color: THEME.accent },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(0, 212, 255, 0.3)' },
                { offset: 1, color: 'rgba(0, 212, 255, 0.02)' }
              ])
            },
            data: outs
          }
        ]
      })
    },
    initChartsShell () {
      this.disposeCharts()
      const hourly = echarts.init(this.$refs.chartHourly, null, { renderer: 'canvas' })
      const gauge = echarts.init(this.$refs.chartGauge, null, { renderer: 'canvas' })
      const zone = echarts.init(this.$refs.chartZone, null, { renderer: 'canvas' })
      const device = echarts.init(this.$refs.chartDevice, null, { renderer: 'canvas' })
      this.charts = [hourly, gauge, zone, device]

      hourly.setOption({
        backgroundColor: 'transparent',
        grid: { left: 48, right: 24, top: 32, bottom: 36 },
        xAxis: { type: 'category', data: [] },
        yAxis: { type: 'value', splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } } },
        series: []
      })
      gauge.setOption({
        backgroundColor: 'transparent',
        series: [{
          type: 'gauge',
          startAngle: 200,
          endAngle: -20,
          min: 0,
          max: 100,
          radius: '88%',
          center: ['50%', '58%'],
          detail: { formatter: '{value}%', color: '#e8f4ff', fontSize: 28, offsetCenter: [0, '24%'] },
          data: [{ value: 0 }]
        }]
      })
      zone.setOption({ backgroundColor: 'transparent', xAxis: { type: 'value' }, yAxis: { type: 'category', data: [] }, series: [{ type: 'bar', data: [] }] })
      device.setOption({ backgroundColor: 'transparent', series: [{ type: 'pie', radius: ['42%', '68%'], center: ['50%', '46%'], data: [] }] })
    },
    async fetchScreenData () {
      try {
        const res = await wcsWarehouseScreenData()
        if (!res.success || !res.data) {
          this.loadError = true
          return
        }
        this.loadError = false
        this.applyPayload(res.data)
        this.updateDataTime()
      } catch (e) {
        this.loadError = true
        if (this.$message) {
          this.$message.error((e.response && e.response.data && e.response.data.message) || e.message || '大屏数据加载失败')
        }
      }
    },
    applyPayload (d) {
      const k = d.kpi || {}
      const ti = trendText(k.trendInPct)
      const to = trendText(k.trendOutPct)
      const ts = trendText(k.trendSkuPct)

      this.kpiList = [
        {
          key: 'in',
          label: '今日入库',
          value: formatQty(k.todayIn),
          unit: '件',
          trendText: ti.text,
          trendClass: ti.cls
        },
        {
          key: 'out',
          label: '今日出库',
          value: formatQty(k.todayOut),
          unit: '件',
          trendText: to.text,
          trendClass: to.cls
        },
        {
          key: 'sku',
          label: '在库 SKU',
          value: formatInt(k.skuCount),
          unit: '',
          trendText: ts.text,
          trendClass: ts.cls
        },
        {
          key: 'alarm',
          label: '当前告警',
          value: formatInt(k.alarmCount),
          unit: '条',
          trendText: '库位故障 / 队列失败 / 调度故障',
          trendClass: 'down'
        }
      ]

      const total = k.totalLocationCount || 0
      const used = k.usedLocationCount || 0
      this.gaugeDetail = { used, free: Math.max(0, total - used) }

      this.alerts = Array.isArray(d.alerts) ? d.alerts : []

      if (d.serverTime) {
        this.serverTimeText = moment(d.serverTime).format('YYYY-MM-DD HH:mm:ss')
      }

      this.asrsVisual = d.asrsVisual || d.AsrsVisual || null
      this.stackerHud = d.stackerHud || d.StackerHud || {}
      this.sowingWall = this.normalizeSowingWallPayload(d.sowingWall || d.SowingWall)

      this.hourlyData = Array.isArray(d.hourly) ? d.hourly : []
      this.flowDaily = d.flowDaily || d.FlowDaily || []
      this.flowWeekly = d.flowWeekly || d.FlowWeekly || []
      this.flowMonthly = d.flowMonthly || d.FlowMonthly || []

      const hourly = this.charts[0]
      const gauge = this.charts[1]
      const zone = this.charts[2]
      const device = this.charts[3]
      if (!hourly || !gauge || !zone || !device) return

      this.$nextTick(() => this.updateFlowChart())

      const occ = Number(k.occupancyPct || 0)
      gauge.setOption({
        backgroundColor: 'transparent',
        series: [{
          type: 'gauge',
          startAngle: 200,
          endAngle: -20,
          min: 0,
          max: 100,
          splitNumber: 10,
          radius: '88%',
          center: ['50%', '58%'],
          axisLine: {
            lineStyle: {
              width: 14,
              color: [[0.6, '#3ecf8e'], [0.85, '#00d4ff'], [1, '#ff5c5c']]
            }
          },
          pointer: { length: '68%', width: 5, itemStyle: { color: '#e8f4ff' } },
          axisTick: { distance: -14, length: 6, lineStyle: { color: THEME.textDim } },
          splitLine: { distance: -18, length: 16, lineStyle: { color: THEME.textDim } },
          axisLabel: { color: THEME.text, distance: 22, fontSize: 11 },
          detail: {
            valueAnimation: true,
            formatter: '{value}%',
            color: '#e8f4ff',
            fontSize: 28,
            offsetCenter: [0, '24%']
          },
          data: [{ value: Math.min(100, Math.max(0, occ)) }]
        }]
      })

      const areas = (d.areaStocks && d.areaStocks.length) ? d.areaStocks : [{ area: '暂无', qty: 0 }]
      zone.setOption({
        backgroundColor: 'transparent',
        grid: { left: 100, right: 36, top: 20, bottom: 24 },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          backgroundColor: 'rgba(11,18,32,0.92)',
          borderColor: THEME.line,
          textStyle: { color: '#cfe4ff' }
        },
        xAxis: {
          type: 'value',
          splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } },
          axisLabel: { color: THEME.text }
        },
        yAxis: {
          type: 'category',
          data: areas.map(a => a.area || '未分区'),
          axisLine: { lineStyle: { color: THEME.textDim } },
          axisLabel: { color: THEME.text, fontSize: 11 }
        },
        series: [{
          type: 'bar',
          barWidth: 12,
          itemStyle: {
            borderRadius: [0, 4, 4, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#0066ff' },
              { offset: 1, color: '#00d4ff' }
            ])
          },
          data: areas.map(a => Number(a.qty || 0))
        }]
      })

      const slices = d.deviceSlices || []
      const pieData = slices
        .filter(s => Number(s.value) > 0)
        .map((s, i) => ({
          name: s.name,
          value: Number(s.value),
          itemStyle: {
            color: ['#3ecf8e', '#00d4ff', '#5c6f89', '#ff5c5c', '#ffb020'][i % 5]
          }
        }))
      device.setOption({
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'item',
          backgroundColor: 'rgba(11,18,32,0.92)',
          borderColor: THEME.line,
          textStyle: { color: '#cfe4ff' }
        },
        legend: {
          bottom: 4,
          textStyle: { color: THEME.text, fontSize: 10 },
          itemWidth: 8,
          itemHeight: 8
        },
        series: [{
          type: 'pie',
          radius: ['40%', '64%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 4, borderColor: '#0b1220', borderWidth: 2 },
          label: { color: THEME.text, fontSize: 11, formatter: '{b}\n{c}' },
          data: pieData.length ? pieData : [{ name: '无队列数据', value: 1, itemStyle: { color: '#3a4a63' } }]
        }]
      })
    }
  }
}
</script>

<style lang="less" scoped>
@bg: #0a0e1a;
@panel: rgba(16, 26, 48, 0.72);
@border: rgba(0, 212, 255, 0.22);
@glow: 0 0 24px rgba(0, 212, 255, 0.12);

.big-screen-outer {
  width: 100vw;
  height: 100vh;
  min-height: 600px;
  background: radial-gradient(ellipse 120% 80% at 50% -20%, #132447 0%, @bg 55%, #05070d 100%);
  overflow: hidden;
  color: #c5d6eb;
}

.big-screen-center {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.big-screen-stage {
  transform-origin: center center;
  box-sizing: border-box;
  padding: 20px 28px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.bs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 72px;
  padding: 0 8px;
  border-bottom: 1px solid @border;
  box-shadow: @glow;
}

.bs-header__title {
  text-align: center;
  flex: 1;
  h1 {
    margin: 0;
    font-size: 34px;
    font-weight: 600;
    letter-spacing: 4px;
    background: linear-gradient(90deg, #e8f4ff, #00d4ff 45%, #7eb6ff);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
}

.bs-header__badge {
  display: inline-block;
  font-size: 11px;
  letter-spacing: 2px;
  color: #00d4ff;
  border: 1px solid @border;
  padding: 2px 10px;
  border-radius: 2px;
  margin-bottom: 6px;
}

.bs-header__sub {
  margin: 6px 0 0;
  font-size: 13px;
  color: #6b7c99;
}

.bs-header__actions {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.bs-header__deco {
  width: 120px;
}

.bs-clock {
  font-family: Consolas, 'Roboto Mono', monospace;
  font-size: 15px;
  color: #9fb7d8;
}

.bs-updated {
  font-size: 12px;
  color: #5c6f89;
}

.bs-fs-btn,
.bs-back-btn {
  border-color: rgba(0, 212, 255, 0.45) !important;
  color: #b8d4f0 !important;
}

.bs-kpi {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  height: 100px;
}

.bs-kpi-card {
  background: @panel;
  border: 1px solid @border;
  border-radius: 4px;
  padding: 12px 18px;
  position: relative;
  overflow: hidden;
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: linear-gradient(180deg, #00d4ff, #0066ff);
    opacity: 0.85;
  }
}

.bs-kpi-card__label {
  font-size: 13px;
  color: #7a8cac;
}

.bs-kpi-card__value {
  margin-top: 4px;
  .num {
    font-size: 28px;
    font-weight: 600;
    color: #e8f4ff;
    font-family: 'Segoe UI', Roboto, sans-serif;
  }
  .unit {
    font-size: 14px;
    margin-left: 4px;
    color: #6b7c99;
  }
}

.bs-kpi-card__trend {
  margin-top: 6px;
  font-size: 12px;
  &.up {
    color: #3ecf8e;
  }
  &.down {
    color: #ff8a8a;
  }
}

.bs-main {
  display: grid;
  grid-template-columns: 0.88fr 1.72fr 0.74fr;
  gap: 14px;
  flex: 1;
  min-height: 0;
  height: 640px;
  max-height: 70vh;
}

.bs-main__left {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
}

.bs-main__left .bs-panel--chart {
  flex: 1.2;
  min-height: 0;
}

.bs-main__left .bs-panel--gauge {
  flex: 0.88;
  min-height: 0;
}

.bs-panel--visual {
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 0;
}

.bs-visual-tabs {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}

.bs-visual-tabs ::v-deep .ant-tabs {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  color: #c5d6eb;
}

.bs-visual-tabs ::v-deep .ant-tabs-bar {
  margin: 0;
  padding: 0 8px 0 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.18);
}

.bs-visual-tabs ::v-deep .ant-tabs-nav .ant-tabs-tab {
  margin: 0 4px 0 0;
  padding: 12px 20px;
  color: #6b7c99;
  font-size: 14px;
}

.bs-visual-tabs ::v-deep .ant-tabs-nav .ant-tabs-tab:hover {
  color: #9fb3c8;
}

.bs-visual-tabs ::v-deep .ant-tabs-nav .ant-tabs-tab-active {
  color: #00d4ff !important;
  font-weight: 600;
}

.bs-visual-tabs ::v-deep .ant-tabs-ink-bar {
  background: #00d4ff;
}

.bs-visual-tabs ::v-deep .ant-tabs-content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.bs-visual-tabs ::v-deep .ant-tabs-tabpane-active {
  flex: 1;
  min-height: 440px;
  overflow: hidden;
  display: flex !important;
  flex-direction: column;
  height: auto !important;
}

.bs-tab-pane-inner {
  height: 100%;
  min-height: 480px;
  display: flex;
  flex-direction: column;
  padding: 8px 10px 10px;
  box-sizing: border-box;
}

.bs-tab-pane-inner ::v-deep .asrs-panel,
.bs-tab-pane-inner ::v-deep .sw-panel {
  flex: 1;
  min-height: 0;
}

.bs-tab-pane-inner--wall ::v-deep .sw-grid {
  max-height: none;
}

.bs-panel__head--flow {
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.bs-flow-tabs {
  ::v-deep .ant-radio-button-wrapper {
    background: rgba(0, 0, 0, 0.25);
    border-color: rgba(0, 212, 255, 0.35) !important;
    color: #8da4bf;
    font-size: 12px;
    height: 28px;
    line-height: 26px;
  }
  ::v-deep .ant-radio-button-wrapper-checked {
    background: rgba(0, 212, 255, 0.18) !important;
    color: #e8f4ff !important;
    box-shadow: none !important;
  }
}

.bs-chart--flow {
  min-height: 120px;
}

.bs-bottom {
  display: grid;
  grid-template-columns: 1.4fr 0.6fr;
  gap: 14px;
  height: 220px;
}

.bs-panel {
  background: @panel;
  border: 1px solid @border;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  box-shadow: @glow;
}

.bs-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bs-panel__title {
  font-size: 14px;
  color: #b8cce6;
  letter-spacing: 1px;
  &::before {
    content: '';
    display: inline-block;
    width: 3px;
    height: 12px;
    background: #00d4ff;
    margin-right: 8px;
    border-radius: 1px;
    vertical-align: middle;
  }
}

.bs-panel__tag {
  font-size: 12px;
  color: #00d4ff;
  border: 1px solid rgba(0, 212, 255, 0.35);
  padding: 0 8px;
  border-radius: 2px;
}

.bs-chart {
  flex: 1;
  min-height: 160px;
}

.bs-chart--gauge {
  min-height: 200px;
}

.bs-gauge-legend {
  display: flex;
  justify-content: center;
  gap: 28px;
  padding: 0 12px 12px;
  font-size: 12px;
  color: #8da4bf;
  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: 6px;
    vertical-align: middle;
    &.used {
      background: #00d4ff;
    }
    &.free {
      background: #3ecf8e;
    }
  }
}

.bs-alert-list {
  flex: 1;
  overflow: auto;
  padding: 8px 12px 12px;
}

.bs-alert-empty {
  margin: 24px 0;
  color: #6b7c99;
}

.bs-alert-item {
  font-size: 13px;
  padding: 8px 10px;
  margin-bottom: 8px;
  border-radius: 2px;
  border-left: 3px solid #5c6f89;
  background: rgba(0, 0, 0, 0.2);
  .time {
    color: #6b7c99;
    margin-right: 10px;
    font-family: Consolas, monospace;
    font-size: 12px;
  }
  .msg {
    color: #c5d6eb;
  }
  &.lv-high {
    border-left-color: #ff5c5c;
    background: rgba(255, 92, 92, 0.08);
  }
  &.lv-mid {
    border-left-color: #ffb020;
    background: rgba(255, 176, 32, 0.06);
  }
  &.lv-low {
    border-left-color: #00d4ff;
  }
}

.bs-chart--zone,
.bs-chart--device {
  min-height: 0;
}
</style>
