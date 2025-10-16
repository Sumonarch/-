<template>
  <div class="page-header-index-wide">
    <!-- 顶部彩色卡片 -->
    <a-row :gutter="16" :style="{ marginBottom: '24px' }">
      <a-col :span="6">
        <div class="stat-card blue-card">
          <div class="stat-title">入库</div>
          <div class="stat-value">53</div>
          <div class="stat-label">今日入库 21</div>
          <div class="stat-label">昨日入库 32</div>
        </div>
      </a-col>
      <a-col :span="6">
        <div class="stat-card yellow-card">
          <div class="stat-title">出库</div>
          <div class="stat-value">20</div>
          <div class="stat-label">今日出库 8</div>
          <div class="stat-label">昨日出库 12</div>
        </div>
      </a-col>
      <a-col :span="6">
        <div class="stat-card purple-card">
          <div class="stat-title">库存</div>
          <div class="stat-value">15</div>
          <div class="stat-label">今日库存 5</div>
          <div class="stat-label">昨日库存 10</div>
        </div>
      </a-col>
      <a-col :span="6">
        <div class="stat-card red-card">
          <div class="stat-title">异常</div>
          <div class="stat-value">5</div>
          <div class="stat-label">今日异常 2</div>
          <div class="stat-label">昨日异常 3</div>
        </div>
      </a-col>
    </a-row>

    <!-- 中间图表区域 -->
    <a-row :gutter="16" :style="{ marginBottom: '24px' }">
      <!-- 左侧环形图 -->
      <a-col :span="8">
        <a-card :bordered="false" class="chart-card">
          <div class="chart-title">仓库类型统计</div>
          <div ref="chart-container">
            <div ref="pieChart" style="width: 100%; height: 250px;"></div>
          </div>
        </a-card>
      </a-col>
      
      <!-- 右侧柱状图 -->
      <a-col :span="16">
        <a-card :bordered="false" class="chart-card">
          <div class="chart-title">作业入库趋势</div>
          <div class="chart-container">
            <div ref="barChart" style="width: 100%; height: 250px;"></div>
          </div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 底部曲线图区域 -->
    <a-row :gutter="16">
      <!-- 入库量趋势 -->
      <a-col :span="6">
        <a-card :bordered="false" class="chart-card">
          <div class="chart-title">入库量趋势</div>
          <div class="chart-container">
            <div ref="lineChart1" style="width: 100%; height: 150px;"></div>
          </div>
        </a-card>
      </a-col>
      
      <!-- 出库库量趋势 -->
      <a-col :span="6">
        <a-card :bordered="false" class="chart-card">
          <div class="chart-title">出库量趋势</div>
          <div class="chart-container">
            <div ref="lineChart2" style="width: 100%; height: 150px;"></div>
          </div>
        </a-card>
      </a-col>
      
      <!-- 库存量趋势 -->
      <a-col :span="6">
        <a-card :bordered="false" class="chart-card">
          <div class="chart-title">库存量趋势</div>
          <div class="chart-container">
            <div ref="lineChart3" style="width: 100%; height: 150px;"></div>
          </div>
        </a-card>
      </a-col>
      
      <!-- 异常量趋势 -->
      <a-col :span="6">
        <a-card :bordered="false" class="chart-card">
          <div class="chart-title">异常量趋势</div>
          <div class="chart-container">
            <div ref="lineChart4" style="width: 100%; height: 150px;"></div>
          </div>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script>
import moment from 'moment'
import * as echarts from 'echarts'
import { Card } from 'ant-design-vue'

export default {
  name: 'WmsWcsAnalysis',
  components: {
    'a-card': Card
  },
  data() {
    return {
      loading: false
    }
  },
  mounted() {
    // 初始化所有图表
    setTimeout(() => {
      this.initPieChart()
      this.initBarChart()
      this.initLineCharts()
    }, 100)
    
    // 监听窗口大小变化，重绘图表
    window.addEventListener('resize', this.handleResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
  },
  methods: {
    handleResize() {
      // 重新调整所有图表大小
      Object.keys(this.$refs).forEach(ref => {
        const element = this.$refs[ref]
        if (element && element instanceof HTMLElement) {
          const chart = echarts.getInstanceByDom(element)
          if (chart) chart.resize()
        }
      })
    },
    
    // 初始化环形图
    initPieChart() {
      const container = this.$refs.pieChart
      if (!container) return
      
      const chart = echarts.init(container)
      chart.setOption({
        tooltip: {
          trigger: 'item',
          formatter: '{a} <br/>{b}: {c} ({d}%)'
        },
        legend: {
          orient: 'vertical',
          right: 10,
          top: 'center',
          data: ['入库', '出库', '库存', '异常']
        },
        series: [
          {
            name: '库存类型',
            type: 'pie',
            radius: ['50%', '70%'],
            avoidLabelOverlap: false,
            label: {
              show: false,
              position: 'center'
            },
            emphasis: {
              label: {
                show: true,
                fontSize: '18',
                fontWeight: 'bold'
              }
            },
            labelLine: {
              show: false
            },
            data: [
              { value: 53, name: '入库', itemStyle: { color: '#4e79a7' } },
              { value: 20, name: '出库', itemStyle: { color: '#f28e2c' } },
              { value: 15, name: '库存', itemStyle: { color: '#e15759' } },
              { value: 5, name: '异常', itemStyle: { color: '#76b7b2' } }
            ]
          }
        ]
      })
    },
    
    // 初始化柱状图
    initBarChart() {
      const container = this.$refs.barChart
      if (!container) return
      
      const chart = echarts.init(container)
      chart.setOption({
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow'
          }
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
        },
        yAxis: {
          type: 'value'
        },
        series: [
          {
            name: '入库量',
            type: 'bar',
            data: [120, 132, 101, 134, 90, 230, 210, 180, 190, 230, 210, 250],
            itemStyle: {
              color: '#4e79a7'
            }
          }
        ]
      })
    },
    
    // 初始化所有曲线图
    initLineCharts() {
      // 入库量趋势图
      this.initSingleLineChart('lineChart1', [12, 19, 13, 15, 20, 22, 18], '#e15759')
      
      // 出库量趋势图
      this.initSingleLineChart('lineChart2', [8, 12, 10, 14, 9, 15, 11], '#4e79a7')
      
      // 库存量趋势图
      this.initSingleLineChart('lineChart3', [5, 8, 10, 7, 12, 9, 15], '#76b7b2')
      
      // 异常量趋势图
      this.initSingleLineChart('lineChart4', [2, 3, 1, 4, 2, 3, 1], '#f28e2c')
    },
    
    // 初始化单个曲线图
    initSingleLineChart(refName, data, color) {
      const container = this.$refs[refName]
      if (!container) return
      
      const chart = echarts.init(container)
      chart.setOption({
        grid: {
          left: '0%',
          right: '0%',
          bottom: '0%',
          top: '10%',
          containLabel: true
        },
        tooltip: {
          trigger: 'axis'
        },
        xAxis: {
          type: 'category',
          show: false,
          data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
        },
        yAxis: {
          type: 'value',
          show: false
        },
        series: [
          {
            data: data,
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: {
              width: 3,
              color: color
            },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                {
                  offset: 0,
                  color: echarts.color.modifyAlpha(color, 0.3)
                },
                {
                  offset: 1,
                  color: echarts.color.modifyAlpha(color, 0)
                }
              ])
            }
          }
        ]
      })
    }
  }
}
</script>

<style lang="less" scoped>
  /* 顶部彩色卡片样式 */
  .stat-card {
    border-radius: 8px;
    padding: 16px;
    color: white;
    height: 100%;
  }
  
  .blue-card {
    background-color: #4e79a7;
  }
  
  .yellow-card {
    background-color: #f28e2c;
  }
  
  .purple-card {
    background-color: #e15759;
  }
  
  .red-card {
    background-color: #76b7b2;
  }
  
  .stat-title {
    font-size: 14px;
    opacity: 0.8;
    margin-bottom: 8px;
  }
  
  .stat-value {
    font-size: 28px;
    font-weight: bold;
    margin-bottom: 12px;
  }
  
  .stat-label {
    font-size: 12px;
    opacity: 0.9;
    margin-bottom: 4px;
  }
  
  /* 图表卡片样式 */
  .chart-card {
    border-radius: 8px;
    padding: 16px;
    background-color: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  }
  
  .chart-title {
    font-size: 14px;
    color: #333;
    margin-bottom: 12px;
    font-weight: 500;
  }
  
  .chart-container {
    width: 100%;
    height: calc(100% - 30px);
  }
</style>
</script>
