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
            <a-button icon="reload" :loading="listLoading" @click="loadTasksAndQueue">刷新任务列表</a-button>
          </a-col>
          <a-col>
            <a-button icon="unordered-list" :loading="queueLoading" @click="loadQueue">刷新消息队列</a-button>
          </a-col>
        </a-row>
        <a-row v-if="schedulerStateCode != null" :gutter="16" style="margin-top: 12px" type="flex" align="middle">
          <a-col>
            <span style="margin-right: 8px">调度器状态</span>
            <a-tag :color="schedulerStateColor(schedulerStateCode)">{{ schedulerStateLabel(schedulerStateCode) }}</a-tag>
            <span v-if="schedulerFaultMessage" style="margin-left: 8px; color: #cf1322">{{ schedulerFaultMessage }}</span>
          </a-col>
          <a-col>
            <a-button size="small" :type="schedulerPaused ? 'default' : 'primary'" :loading="pauseLoading" @click="toggleSchedulerPause">
              {{ schedulerPaused ? '恢复自动下发' : '暂停自动下发' }}
            </a-button>
          </a-col>
          <a-col>
            <a-button size="small" :loading="faultLoading" @click="clearSchedulerFault">清除故障锁</a-button>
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

    <a-card :bordered="false" style="margin-top: 16px">
      <template slot="title">
        WCS 任务消息队列（持久化；UseQueue=true 时入队）
        <span style="font-weight: normal; color: #888; font-size: 13px">按更新时间倒序，每类最多 300 条</span>
      </template>
      <a-tabs v-model="queueTabKey" @change="onQueueTabChange">
        <a-tab-pane key="all" tab="全部" />
        <a-tab-pane key="0" tab="等待" />
        <a-tab-pane key="1" tab="下发中" />
        <a-tab-pane key="2" tab="执行中" />
        <a-tab-pane key="3" tab="成功" />
        <a-tab-pane key="4" tab="失败" />
        <a-tab-pane key="5" tab="已取消" />
      </a-tabs>
      <a-table
        :columns="queueColumns"
        :data-source="queueList"
        :loading="queueLoading"
        :pagination="{ pageSize: 12, showTotal: (t) => `共 ${t} 条` }"
        :scroll="{ x: 1580 }"
        :row-key="(r) => r.id"
        size="middle"
        style="margin-top: 8px"
      >
        <template slot="queueId" slot-scope="text, record">
          <a-tooltip :title="record.id">
            <span>{{ shortId(record.id) }}</span>
          </a-tooltip>
        </template>
        <template slot="taskType" slot-scope="text">
          {{ queueTaskTypeLabel(text) }}
        </template>
        <template slot="queueState" slot-scope="text, record">
          <a-tooltip v-if="isQueueFailed(record) && queueFailMessage(record)" :title="queueFailMessage(record)" placement="topLeft">
            <a-tag class="queue-state-tag queue-state-tag--fail" :color="queueStateColor(record && record.state != null ? record.state : text)">
              {{ queueStateLabel(record && record.state != null ? record.state : text) }}
            </a-tag>
          </a-tooltip>
          <a-tag
            v-else
            class="queue-state-tag"
            :color="queueStateColor(record && record.state != null ? record.state : text)"
          >
            {{ queueStateLabel(record && record.state != null ? record.state : text) }}
          </a-tag>
        </template>
        <template slot="queueCmd" slot-scope="text, record">
          <span v-if="record.command">
            {{ record.command.taskId }} / {{ funcLabel(record.command.functionCode) }}
          </span>
          <span v-else>—</span>
        </template>
        <template slot="queuePickDrop" slot-scope="text, record">
          <span v-if="record.command">
            取 {{ record.command.pickupLeftRight }}/{{ record.command.pickupLevel }}/{{ record.command.pickupColumn }}
            · 放 {{ record.command.dropoffLeftRight }}/{{ record.command.dropoffLevel }}/{{ record.command.dropoffColumn }}
          </span>
          <span v-else>—</span>
        </template>
        <template slot="queueLoc" slot-scope="text, record">
          <span>{{ shortId(record.primaryLocationId) || '—' }}</span>
        </template>
        <template slot="queueFront" slot-scope="text, record">
          <span>{{ shortId(record.frontPartnerLocationId) || '—' }}</span>
        </template>
        <template slot="queueCreated" slot-scope="text">
          {{ formatTime(text) }}
        </template>
        <template slot="queueLastError" slot-scope="text, record">
          <div v-if="isQueueFailed(record)" class="queue-fail-detail">
            <div v-if="queueFailMessage(record)" class="queue-fail-detail__text">{{ queueFailMessage(record) }}</div>
            <span v-else class="queue-fail-detail__empty">暂无失败说明</span>
          </div>
          <span v-else-if="queueFailMessage(record)" class="queue-other-error">{{ queueFailMessage(record) }}</span>
          <span v-else style="color: #bfbfbf">—</span>
        </template>
        <template slot="queueAction" slot-scope="text, record">
          <a-popconfirm
            v-if="isQueueWait(record)"
            title="确定取消该等待中的任务？"
            @confirm="() => cancelQueueItem(record)"
          >
            <a>取消</a>
          </a-popconfirm>
          <span v-else style="color: #999">—</span>
        </template>
      </a-table>
    </a-card>

    <a-card :bordered="false" title="下发任务记录（本服务内存，重启后清空）" style="margin-top: 16px">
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
  stackerCraneQueueSnapshot,
  stackerCraneSchedulerDeviceState,
  stackerCraneCancelQueueItem,
  stackerCraneSetSchedulerPause,
  stackerCraneClearSchedulerFault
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
    conveyorLineId: 1,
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
      tasks: [],
      listLoading: false,
      queueList: [],
      queueTabKey: 'all',
      queueLoading: false,
      schedulerState: null,
      schedulerStateCode: null,
      schedulerFaultMessage: '',
      pauseLoading: false,
      faultLoading: false,
      taskModalVisible: false,
      submitLoading: false,
      applyRules: true,
      form: defaultForm(),
      columns: [
        { title: '时间', dataIndex: 'createdAt', width: 180, scopedSlots: { customRender: 'createdAt' } },
        { title: '任务ID', dataIndex: 'taskId', width: 90 },
        { title: '功能', dataIndex: 'functionCode', scopedSlots: { customRender: 'functionCode' } },
        { title: '命令', dataIndex: 'commandCode', scopedSlots: { customRender: 'commandCode' } },
        { title: '接驳线', dataIndex: 'conveyorLineId', width: 80 },
        { title: '任务结果', dataIndex: 'plcOutcome', width: 200, scopedSlots: { customRender: 'plcOutcome' } },
        { title: '说明', dataIndex: 'resultDetail', ellipsis: true, scopedSlots: { customRender: 'resultDetail' } },
        { title: '取货(左右/层/列)', scopedSlots: { customRender: 'pick' } },
        { title: '放货(左右/层/列)', scopedSlots: { customRender: 'drop' } }
      ],
      queueColumns: [
        { title: '队列项', dataIndex: 'id', width: 120, scopedSlots: { customRender: 'queueId' } },
        { title: '设备', dataIndex: 'deviceId', width: 90 },
        { title: '类型', dataIndex: 'taskType', width: 88, scopedSlots: { customRender: 'taskType' } },
        { title: '优先级', dataIndex: 'priority', width: 72 },
        { title: '序号', dataIndex: 'sequence', width: 72 },
        { title: '状态', dataIndex: 'state', width: 100, scopedSlots: { customRender: 'queueState' } },
        { title: 'PLC任务/功能', scopedSlots: { customRender: 'queueCmd' }, width: 200 },
        { title: '取/放坐标', scopedSlots: { customRender: 'queuePickDrop' }, width: 360 },
        { title: '库位', scopedSlots: { customRender: 'queueLoc' }, width: 110 },
        { title: '前排(双伸)', scopedSlots: { customRender: 'queueFront' }, width: 110 },
        { title: '入队时间', dataIndex: 'createdAt', width: 168, scopedSlots: { customRender: 'queueCreated' } },
        { title: '说明 / 失败信息', key: 'lastError', width: 280, scopedSlots: { customRender: 'queueLastError' } },
        { title: '操作', key: 'action', width: 72, fixed: 'right', scopedSlots: { customRender: 'queueAction' } }
      ]
    }
  },
  computed: {
    schedulerPaused () {
      return this.schedulerStateCode === 3
    }
  },
  mounted () {
    this.loadPlc()
    this.loadTasks()
    this.loadQueue()
  },
  methods: {
    shortId (v) {
      if (v == null || v === '') return ''
      const s = String(v)
      return s.length > 10 ? s.slice(0, 8) + '…' : s
    },
    queueTaskTypeLabel (v) {
      const m = { 1: '入库', 2: '出库', 3: '移库', 4: '加放', 5: '盘点' }
      return m[v] != null ? m[v] : (v != null ? String(v) : '—')
    },
    queueStateLabel (v) {
      const n = this.normalizeQueueState(v)
      const m = { 0: '等待', 1: '下发中', 2: '执行中', 3: '成功', 4: '失败', 5: '已取消' }
      return n != null && m[n] != null ? m[n] : (v != null && v !== '' ? String(v) : '—')
    },
    /** API 可能返回数字或字符串，统一为 0～5 */
    normalizeQueueState (v) {
      if (v === undefined || v === null || v === '') return null
      const n = Number(v)
      return Number.isNaN(n) ? null : n
    },
    /** 与 Ant Design 语义一致，已取消避免用 default（浅色底对比度差）；全部用实色保证可读 */
    queueStateColor (v) {
      const n = this.normalizeQueueState(v)
      const colors = {
        0: '#1677FF', // 等待
        1: '#FA8C16', // 下发中
        2: '#13C2C2', // 执行中
        3: '#52C41A', // 成功
        4: '#F5222D', // 失败
        5: '#8C8C8C' // 已取消（灰，与等待蓝区分）
      }
      return n != null && colors[n] != null ? colors[n] : '#BFBFBF'
    },
    isQueueWait (record) {
      const v = record && record.state
      const n = v === undefined || v === null ? NaN : Number(v)
      return n === 0
    },
    isQueueFailed (record) {
      return this.normalizeQueueState(record && record.state) === 4
    },
    /** 兼容 camelCase / PascalCase */
    queueFailMessage (record) {
      if (!record) return ''
      const s = record.lastError != null && record.lastError !== '' ? record.lastError : record.LastError
      return s != null && String(s).trim() !== '' ? String(s).trim() : ''
    },
    onQueueTabChange () {
      this.loadQueue()
    },
    schedulerStateLabel (v) {
      const m = { 0: '空闲', 1: '运行中', 2: '故障', 3: '暂停' }
      return m[v] != null ? m[v] : (v != null ? String(v) : '—')
    },
    schedulerStateColor (v) {
      const m = { 0: 'green', 1: 'processing', 2: 'red', 3: 'orange' }
      return m[v] || 'default'
    },
    async loadQueue () {
      this.queueLoading = true
      try {
        const params = { maxItems: 300 }
        if (this.queueTabKey && this.queueTabKey !== 'all') {
          const n = parseInt(this.queueTabKey, 10)
          if (!isNaN(n)) params.state = n
        }
        const [q, s] = await Promise.all([
          stackerCraneQueueSnapshot(params),
          stackerCraneSchedulerDeviceState({})
        ])
        this.queueList = (q.success && q.data && Array.isArray(q.data)) ? q.data : []
        if (s.success && s.data !== undefined && s.data !== null) {
          const d = s.data
          if (typeof d === 'number' || typeof d === 'string') {
            this.schedulerState = d
            this.schedulerStateCode = Number(d)
            this.schedulerFaultMessage = ''
          } else {
            this.schedulerState = d
            this.schedulerStateCode = d.state != null ? Number(d.state) : null
            const code = d.faultAbnormalCode
            const msg = d.faultMessage
            if (code != null && msg) this.schedulerFaultMessage = `异常码 ${code}：${msg}`
            else if (msg) this.schedulerFaultMessage = msg
            else this.schedulerFaultMessage = ''
          }
        }
      } catch (e) {
        this.$message.error('加载消息队列失败')
        this.queueList = []
      } finally {
        this.queueLoading = false
      }
    },
    async cancelQueueItem (record) {
      if (!record || !record.id) return
      try {
        const res = await stackerCraneCancelQueueItem(record.id)
        if (res.success) {
          this.$message.success(res.message || (res.data ? '已取消' : '无法取消'))
          await this.loadQueue()
          await this.loadTasks()
        } else {
          this.$message.error(res.message || '取消失败')
        }
      } catch (e) {
        this.$message.error((e.response && e.response.data && e.response.data.message) || e.message || '请求失败')
      }
    },
    async toggleSchedulerPause () {
      const next = !this.schedulerPaused
      this.pauseLoading = true
      try {
        const res = await stackerCraneSetSchedulerPause(next)
        if (res.success) {
          this.$message.success(res.message || (next ? '已暂停' : '已恢复'))
          await this.loadQueue()
        } else {
          this.$message.error(res.message || '操作失败')
        }
      } catch (e) {
        this.$message.error((e.response && e.response.data && e.response.data.message) || e.message || '请求失败')
      } finally {
        this.pauseLoading = false
      }
    },
    async clearSchedulerFault () {
      this.faultLoading = true
      try {
        const res = await stackerCraneClearSchedulerFault()
        if (res.success) {
          this.$message.success(res.message || '已清除')
          await this.loadQueue()
          await this.loadPlc()
        } else {
          this.$message.error(res.message || '操作失败')
        }
      } catch (e) {
        this.$message.error((e.response && e.response.data && e.response.data.message) || e.message || '请求失败')
      } finally {
        this.faultLoading = false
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
        if (!this.form.conveyorLineId) this.form.conveyorLineId = 1
      }
      if (v === 1) {
        this.form.dropoffLeftRight = 0
        this.form.dropoffLevel = 0
        this.form.dropoffColumn = 0
        if (!this.form.pickupLeftRight) this.form.pickupLeftRight = 1
        if (!this.form.conveyorLineId) this.form.conveyorLineId = 1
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
      const m = { 1: '功能1完成', 2: '功能2完成', 3: '功能3完成', 4: '功能4完成', 5: '功能5完成', 6: '功能6完成',
        7: '异常', 8: '空闲', 9: '忙碌', 10: '复位完成' }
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
        if (res.success) {
          await this.loadTasks()
          await this.loadQueue()
        }
      } catch (e) {
        this.$message.error('读取 PLC 失败')
        this.plc = null
      } finally {
        this.plcLoading = false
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
    async loadTasksAndQueue () {
      await this.loadTasks()
      await this.loadQueue()
    }
  }
}
</script>

<style scoped>
.queue-state-tag {
  margin: 0;
  min-width: 4.5em;
  text-align: center;
  font-weight: 500;
  border: none;
}
.queue-state-tag--fail {
  cursor: help;
}
.queue-fail-detail__text {
  color: #cf1322;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
}
.queue-fail-detail__empty {
  color: #bfbfbf;
  font-size: 12px;
}
.queue-other-error {
  color: #595959;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
