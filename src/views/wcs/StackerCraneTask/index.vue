<template>
  <div>
    <x-card>
      <div slot="content">
        <a-row :gutter="16" type="flex" align="middle">
          <a-col>
            <a-button type="primary" icon="plus" @click="openTaskModal">新建任务</a-button>
          </a-col>
          <a-col>
            <a-button type="primary" icon="reload" :loading="plcLoading" @click="loadPlc">刷新 PLC 状态</a-button>
          </a-col>
          <a-col>
            <a-button type="default" icon="sync" :loading="reconnectLoading" @click="reconnectPlc">重新对接堆垛机</a-button>
          </a-col>
          <a-col>
            <a-button icon="reload" :loading="listLoading" @click="loadTasks">刷新任务列表</a-button>
          </a-col>
        </a-row>
        <a-descriptions v-if="plc" bordered size="small" style="margin-top: 16px" title="当前 PLC 状态（读寄存器 0～3）">
          <a-descriptions-item label="状态码">{{ plc.status }} {{ statusText(plc.status) }}</a-descriptions-item>
          <a-descriptions-item label="任务ID">{{ plc.taskId }}</a-descriptions-item>
          <a-descriptions-item label="异常码">{{ plc.abnormalCode }} {{ plc.abnormalDescription || abnormalHint(plc.abnormalCode) }}</a-descriptions-item>
          <a-descriptions-item v-if="plc.status === 7 && plc.abnormalDescription" label="故障说明" :span="3">{{ plc.abnormalDescription }}</a-descriptions-item>
          <a-descriptions-item label="数据交换">{{ plc.dataExchangeStatus }}</a-descriptions-item>
        </a-descriptions>
        <a-empty v-else-if="!plcLoading" description="暂无 PLC 数据，请检查 Modbus 是否启用" />
      </div>
    </x-card>

    <a-card :bordered="false" title="下发任务记录（数据库持久化）" style="margin-top: 16px">
      <a-table
        :columns="columns"
        :data-source="tasks"
        :loading="listLoading"
        :pagination="{ pageSize: 15, showTotal: (t) => `共 ${t} 条` }"
        :row-key="(r) => r.id"
        size="middle"
      >
        <template slot="createdAt" slot-scope="text">
          {{ formatTime(text) }}
        </template>
        <template slot="lastPlcReportedTaskId" slot-scope="text">
          {{ text != null && text !== '' ? text : '—' }}
        </template>
        <template slot="functionCode" slot-scope="text">
          {{ funcLabel(text) }}
        </template>
        <template slot="commandCode" slot-scope="text">
          {{ cmdLabel(text) }}
        </template>
        <template slot="pick" slot-scope="text, record">
          {{ record.pickupLeftRight }}/{{ record.pickupLevel }}/{{ record.pickupColumn }}
        </template>
        <template slot="drop" slot-scope="text, record">
          {{ record.dropoffLeftRight }}/{{ record.dropoffLevel }}/{{ record.dropoffColumn }}
        </template>
        <template slot="plcOutcome" slot-scope="text, record">
          <a-tag :color="outcomeColor(record.plcOutcome)">{{ outcomeLabel(record.plcOutcome) }}</a-tag>
          <span v-if="record.isLocationStatusSynced" style="margin-left: 4px"><a-tag color="cyan">库位已同步</a-tag></span>
        </template>
        <template slot="resultDetail" slot-scope="text, record">
          <span style="white-space: pre-wrap">{{ resultLine(record) }}</span>
        </template>
        <template slot="manualAction" slot-scope="text, record">
          <a-popconfirm
            v-if="canManualComplete(record)"
            title="确认现场已结束？将把本行标为「已完成」并尝试结束关联业务队列。"
            ok-text="确认"
            cancel-text="取消"
            @confirm="() => manualCompleteTask(record)"
          >
            <a-button type="link" size="small" style="padding: 0">手动改为已完成</a-button>
          </a-popconfirm>
          <span v-else style="color: rgba(0,0,0,.25)">—</span>
        </template>
      </a-table>
    </a-card>

    <a-modal
      title="新建堆垛任务"
      :visible="taskModalVisible"
      :confirmLoading="submitLoading"
      width="800px"
      ok-text="下发"
      cancel-text="取消"
      @ok="handleSubmitTask"
      @cancel="taskModalVisible = false"
    >
      <a-form :label-col="{ span: 8 }" :wrapper-col="{ span: 14 }">
        <a-divider orientation="left">基本</a-divider>
        <a-row :gutter="8">
          <a-col :span="12">
            <a-form-item label="任务ID">
              <a-input-number v-model="form.taskId" :min="0" :max="65535" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="按功能码自动清零">
              <a-checkbox v-model="applyRules">applyRules（出库清放货侧、入库清取货侧等）</a-checkbox>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="8">
          <a-col :span="12">
            <a-form-item label="功能码">
              <a-select v-model="form.functionCode" style="width: 100%" @change="onFunctionCodeChange">
                <a-select-option :value="1">1 出库</a-select-option>
                <a-select-option :value="2">2 入库</a-select-option>
                <a-select-option :value="3">3 调仓</a-select-option>
                <a-select-option :value="4">4 移动到目标位</a-select-option>
                <a-select-option :value="5">5 取箱到货叉</a-select-option>
                <a-select-option :value="6">6 放箱到目标位</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="命令码">
              <a-select v-model="form.commandCode" style="width: 100%">
                <a-select-option :value="0">0 无/准备</a-select-option>
                <a-select-option :value="1">1 启动</a-select-option>
                <a-select-option :value="2">2 停止</a-select-option>
                <a-select-option :value="3">3 急停</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-alert
          v-if="form.functionCode === 2"
          type="warning"
          show-icon
          style="margin-bottom: 12px"
          message="入库说明"
          description="入库时设备需从接驳线取货再放入货位，货叉必须无货。若界面或 PLC 提示「货叉上已检测有物料，不能取」，对应协议异常码 12：请先完成放货/退库或现场处理清空货叉，再发入库任务。请勾选「按功能码自动清零」，取货侧将按协议置 0。"
        />
        <a-alert
          v-if="form.functionCode === 1"
          type="info"
          show-icon
          style="margin-bottom: 12px"
          message="出库说明"
          description="「移位取货之后、还没放货就报物料超出货叉」很常见：取货完成后叉齿已带载，PLC 会在带载行走或去放货途中持续判断物料相对叉齿是否超限（异常码 11），并在放货动作之前就停机报警，并不是放货步骤或上位机写错。请核对：① 取货位移(7) 单伸/双伸是否与料型一致；② 取货后物料是否前探、超高；③ 运行中振动导致光电误报。需现场看叉上实物与 PLC 探货逻辑。"
        />
        <a-alert
          v-if="[3, 4, 5, 6].indexOf(form.functionCode) >= 0"
          type="warning"
          show-icon
          style="margin-bottom: 12px"
          message="接驳线与库位坐标（协议）"
          description="功能 3 调仓：接驳线为 0。勾选「按功能码自动清零」时：纯接驳移动（未填库位坐标）会按配置默认线——4/5 为出库接驳线，6 为入库接驳线；若填写库位坐标则接驳线须为 0。默认接驳线在「堆垛机与队列策略」Modbus 区配置（入库/出库默认接驳线）。"
        />
        <a-row :gutter="8">
          <a-col :span="12">
            <a-form-item label="接驳线">
              <a-select v-model="form.conveyorLineId" style="width: 100%">
                <a-select-option :value="0">0</a-select-option>
                <a-select-option :value="1">1 左线</a-select-option>
                <a-select-option :value="2">2 右线</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="货叉位移(取/放)">
              <span>取 {{ form.pickupForkStroke }} / 放 {{ form.dropoffForkStroke }}（1单伸 2双伸）</span>
            </a-form-item>
          </a-col>
        </a-row>

        <a-divider orientation="left">取货目标（地址 4～7）</a-divider>
        <a-row :gutter="8">
          <a-col :span="8">
            <a-form-item label="左右仓" :label-col="{ span: 10 }" :wrapper-col="{ span: 14 }">
              <a-select v-model="form.pickupLeftRight" style="width: 100%">
                <a-select-option :value="0">0</a-select-option>
                <a-select-option :value="1">1 左</a-select-option>
                <a-select-option :value="2">2 右</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="层" :label-col="{ span: 8 }" :wrapper-col="{ span: 16 }">
              <a-input-number v-model="form.pickupLevel" :min="0" :max="65535" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="列" :label-col="{ span: 8 }" :wrapper-col="{ span: 16 }">
              <a-input-number v-model="form.pickupColumn" :min="0" :max="65535" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="取货位移" :label-col="{ span: 4 }" :wrapper-col="{ span: 18 }">
          <a-radio-group v-model="form.pickupForkStroke">
            <a-radio :value="1">1 单伸</a-radio>
            <a-radio :value="2">2 双伸</a-radio>
          </a-radio-group>
        </a-form-item>

        <a-divider orientation="left">放货目标（地址 8～11）</a-divider>
        <a-row :gutter="8">
          <a-col :span="8">
            <a-form-item label="左右仓" :label-col="{ span: 10 }" :wrapper-col="{ span: 14 }">
              <a-select v-model="form.dropoffLeftRight" style="width: 100%">
                <a-select-option :value="0">0</a-select-option>
                <a-select-option :value="1">1 左</a-select-option>
                <a-select-option :value="2">2 右</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="层" :label-col="{ span: 8 }" :wrapper-col="{ span: 16 }">
              <a-input-number v-model="form.dropoffLevel" :min="0" :max="65535" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="列" :label-col="{ span: 8 }" :wrapper-col="{ span: 16 }">
              <a-input-number v-model="form.dropoffColumn" :min="0" :max="65535" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="放货位移" :label-col="{ span: 4 }" :wrapper-col="{ span: 18 }">
          <a-radio-group v-model="form.dropoffForkStroke">
            <a-radio :value="1">1 单伸</a-radio>
            <a-radio :value="2">2 双伸</a-radio>
          </a-radio-group>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { XCard } from '@/components'
import {
  stackerCraneTaskList,
  stackerCraneReadState,
  stackerCraneWriteTask,
  stackerCraneReconnect,
  stackerCraneManualComplete
} from '@/api/modular/wcs/StackerCrane'

function defaultForm () {
  return {
    pickupLeftRight: 0,
    pickupLevel: 0,
    pickupColumn: 0,
    pickupForkStroke: 1,
    dropoffLeftRight: 0,
    dropoffLevel: 0,
    dropoffColumn: 0,
    dropoffForkStroke: 1,
    conveyorLineId: 2,
    functionCode: 1,
    commandCode: 1,
    taskId: 1
  }
}

export default {
  name: 'StackerCraneTask',
  components: { XCard },
  data () {
    return {
      plc: null,
      plcLoading: false,
      reconnectLoading: false,
      tasks: [],
      listLoading: false,
      taskModalVisible: false,
      submitLoading: false,
      applyRules: true,
      form: defaultForm(),
      columns: [
        { title: '时间', dataIndex: 'createdAt', width: 180, scopedSlots: { customRender: 'createdAt' } },
        { title: '任务ID', dataIndex: 'taskId', width: 90 },
        { title: 'PLC回传任务号', dataIndex: 'lastPlcReportedTaskId', width: 110, scopedSlots: { customRender: 'lastPlcReportedTaskId' } },
        { title: '功能', dataIndex: 'functionCode', scopedSlots: { customRender: 'functionCode' } },
        { title: '命令', dataIndex: 'commandCode', scopedSlots: { customRender: 'commandCode' } },
        { title: '接驳线', dataIndex: 'conveyorLineId', width: 80 },
        { title: '任务结果', dataIndex: 'plcOutcome', width: 200, scopedSlots: { customRender: 'plcOutcome' } },
        { title: '说明', dataIndex: 'resultDetail', ellipsis: true, scopedSlots: { customRender: 'resultDetail' } },
        { title: '取货(左右/层/列)', scopedSlots: { customRender: 'pick' } },
        { title: '放货(左右/层/列)', scopedSlots: { customRender: 'drop' } },
        { title: '操作', key: 'manualAction', width: 150, scopedSlots: { customRender: 'manualAction' }, fixed: 'right' }
      ]
    }
  },
  mounted () {
    this.loadPlc()
    this.loadTasks()
  },
  methods: {
    canManualComplete (record) {
      const v = record.plcOutcome
      if (v === 'success' || v === 'failed') return false
      return true
    },
    async manualCompleteTask (record) {
      try {
        const res = await stackerCraneManualComplete({ id: record.id })
        if (res.success) {
          this.$message.success(res.message || '已标为已完成')
          await this.loadTasks()
        } else {
          this.$message.error(res.message || '操作失败')
        }
      } catch (e) {
        const msg = (e.response && e.response.data && (e.response.data.message || e.response.data.Message)) || e.message || '请求失败'
        this.$message.error(msg)
      }
    },
    outcomeLabel (v) {
      const m = { pending: '待反馈', running: '执行中', success: '已完成', failed: '异常' }
      return m[v] || (v || '待反馈')
    },
    outcomeColor (v) {
      const m = { pending: 'default', running: 'processing', success: 'green', failed: 'red' }
      return m[v] || 'default'
    },
    resultLine (record) {
      const parts = []
      if (record.resultDetail) parts.push(record.resultDetail)
      if (record.lastPlcReportedTaskId != null && record.lastPlcReportedTaskId !== '' && record.lastPlcReportedTaskId !== undefined) {
        parts.push(`PLC寄存器1任务号 ${record.lastPlcReportedTaskId}`)
      }
      if (record.lastPlcStatus != null && record.lastPlcStatus !== undefined) {
        parts.push(`PLC状态码 ${record.lastPlcStatus}${this.statusText(record.lastPlcStatus)}`)
      }
      if (record.lastPlcAbnormalCode != null && record.lastPlcAbnormalCode !== '' && record.lastPlcAbnormalCode !== 0) {
        parts.push(`异常码 ${record.lastPlcAbnormalCode}${this.abnormalHint(record.lastPlcAbnormalCode)}`)
      }
      if (record.plcFeedbackAt) parts.push(`更新 ${this.formatTime(record.plcFeedbackAt)}`)
      return parts.filter(Boolean).join(' · ') || '—'
    },
    abnormalHint (code) {
      if (code == null || code === '') return ''
      const m = {
        12: '（叉齿已有料，无法取货）',
        11: '（物料探出/超出货叉，与 HMI「物料超出货叉」一致）',
        13: '（取货完成但叉齿无料）',
        18: '（命令错误）'
      }
      return m[code] || ''
    },
    onFunctionCodeChange (v) {
      if (v === 2) {
        this.form.pickupLeftRight = 0
        this.form.pickupLevel = 0
        this.form.pickupColumn = 0
        if (!this.form.dropoffLeftRight) this.form.dropoffLeftRight = 1
        this.form.conveyorLineId = 1
      } else if (v === 1) {
        this.form.dropoffLeftRight = 0
        this.form.dropoffLevel = 0
        this.form.dropoffColumn = 0
        if (!this.form.pickupLeftRight) this.form.pickupLeftRight = 1
        this.form.conveyorLineId = 2
      } else if (v === 3) {
        this.form.conveyorLineId = 0
      } else if (v === 4 || v === 5) {
        this.form.conveyorLineId = 2
      } else if (v === 6) {
        this.form.conveyorLineId = 1
      }
    },
    openTaskModal () {
      this.form = defaultForm()
      this.applyRules = true
      this.taskModalVisible = true
    },
    async handleSubmitTask () {
      const p = { ...this.form }
      // 保证为整数
      Object.keys(p).forEach((k) => {
        p[k] = Math.max(0, Math.min(65535, parseInt(p[k], 10) || 0))
      })
      p.pickupForkStroke = Math.min(2, Math.max(1, parseInt(p.pickupForkStroke, 10) || 1))
      p.dropoffForkStroke = Math.min(2, Math.max(1, parseInt(p.dropoffForkStroke, 10) || 1))
      // 入库：取货侧必须为 0（与协议一致，避免误带取货位导致 PLC 走取货）
      if (p.functionCode === 2) {
        p.pickupLeftRight = 0
        p.pickupLevel = 0
        p.pickupColumn = 0
      }
      // 功能 4/5/6 + applyRules：接驳线≠0 时后端会把两侧库位坐标全清 0，易造成「以为选了接驳线 1 却和库位对不上」
      if (this.applyRules && (p.functionCode === 4 || p.functionCode === 5 || p.functionCode === 6)) {
        if (p.conveyorLineId !== 0) {
          const anyWh =
            p.pickupLeftRight || p.pickupLevel || p.pickupColumn ||
            p.dropoffLeftRight || p.dropoffLevel || p.dropoffColumn
          if (anyWh) {
            this.$message.error('功能码 4/5/6：已填写库位坐标时，接驳线须为 0；若须走接驳线 1/2，请清空取货/放货的左右·层·列后再下发。')
            return
          }
        }
      }
      this.submitLoading = true
      try {
        const res = await stackerCraneWriteTask(p, { applyRules: this.applyRules })
        if (res.success) {
          this.$message.success(res.message || '下发成功')
          this.taskModalVisible = false
          await this.loadPlc()
        } else {
          this.$message.error(res.message || '下发失败')
        }
      } catch (e) {
        this.$message.error((e.response && e.response.data && e.response.data.message) || e.message || '请求失败')
      } finally {
        this.submitLoading = false
      }
    },
    formatTime (t) {
      if (!t) return ''
      const d = new Date(t)
      return isNaN(d.getTime()) ? String(t) : d.toLocaleString('zh-CN')
    },
    funcLabel (v) {
      const m = { 1: '出库', 2: '入库', 3: '调仓', 4: '移动到目标位', 5: '取箱到货叉', 6: '放箱到目标位' }
      return m[v] != null ? v + ' ' + m[v] : v
    },
    cmdLabel (v) {
      const m = { 0: '无', 1: '启动', 2: '停止', 3: '急停' }
      return m[v] != null ? v + ' ' + m[v] : v
    },
    statusText (s) {
      const m = { 0: '空闲', 1: '功能1完成', 2: '功能2完成', 3: '功能3完成', 4: '功能4完成', 5: '功能5完成', 6: '功能6完成',
        7: '异常', 8: '空闲(兼容旧版)', 9: '忙碌', 10: '复位完成' }
      return m[s] ? `(${m[s]})` : ''
    },
    async loadPlc () {
      this.plcLoading = true
      try {
        const res = await stackerCraneReadState()
        this.plc = (res.success && res.data) ? res.data : null
        if (res.success && !this.plc && res.message) {
          this.$message.warning(res.message)
        }
      } catch (e) {
        this.$message.error('读取 PLC 失败')
        this.plc = null
      } finally {
        try {
          await this.loadTasks()
        } catch (_) {}
        this.plcLoading = false
      }
    },
    async reconnectPlc () {
      this.reconnectLoading = true
      try {
        const res = await stackerCraneReconnect()
        if (res.success) {
          if (res.data === true) {
            this.$message.success(res.message || '已重新连接堆垛机')
          } else {
            this.$message.warning(res.message || '重连失败，请检查网络与配置')
          }
          await this.loadPlc()
        } else {
          this.$message.error(res.message || '重新对接失败')
        }
      } catch (e) {
        this.$message.error((e.response && e.response.data && e.response.data.message) || e.message || '重新对接失败')
      } finally {
        this.reconnectLoading = false
      }
    },
    async loadTasks () {
      this.listLoading = true
      try {
        const res = await stackerCraneTaskList({ max: 100 })
        this.tasks = (res.success && res.data && Array.isArray(res.data)) ? res.data : []
      } catch (e) {
        this.$message.error('加载任务列表失败')
        this.tasks = []
      } finally {
        this.listLoading = false
      }
    },
  }
}
</script>
