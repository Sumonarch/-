<template>
  <div>
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="关键字">
                <a-input
                  v-model="queryParam.name"
                  allow-clear
                  placeholder="事件类型、单号或载荷 JSON 片段"
                />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="状态">
                <a-select v-model="queryParam.code" allow-clear placeholder="全部" style="width: 100%">
                  <a-select-option value="待执行">待执行</a-select-option>
                  <a-select-option value="执行中">执行中</a-select-option>
                  <a-select-option value="已完成">已完成</a-select-option>
                  <a-select-option value="失败">失败</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              <a-button style="margin-left: 8px" @click="resetQuery">重置</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false">
      <s-table
        ref="table"
        :columns="columns"
        :data="loadData"
        :alert="false"
        :row-key="(r) => r.id"
        :rowSelection="{ selectedRowKeys: selectedRowKeys, onChange: onSelectChange }"
        :pagination="{
          pageSizeOptions: ['10', '20', '50', '100'],
          showSizeChanger: true,
          pageSize: 20,
          showTotal: (total) => `共 ${total} 条`
        }"
      >
        <template slot="operator">
          <a-popconfirm
            title="立即按顺序尝试执行下一条待执行消息（与后台定时调度相同，设备忙时可能无操作）？"
            @confirm="processNextNow"
          >
            <a-button type="primary" icon="caret-right" :loading="processNextLoading">立即执行</a-button>
          </a-popconfirm>
          <a-button icon="reload" style="margin-left: 8px" @click="$refs.table.refresh(false)">刷新</a-button>
        </template>
        <span slot="eventType" slot-scope="text">
          <a-tooltip :title="text">
            <span>{{ eventTypeLabel(text) }}</span>
          </a-tooltip>
        </span>
        <span slot="payload" slot-scope="text, record">
          <a-tooltip :title="record.payloadJson || ''">
            <span class="payload-ellipsis">{{ payloadSummary(record) }}</span>
          </a-tooltip>
        </span>
        <span slot="status" slot-scope="text">
          <a-tag :color="statusColor(text)">{{ text || '—' }}</a-tag>
        </span>
        <span slot="errorMessage" slot-scope="text">
          <a-tooltip v-if="text" :title="text">
            <span class="payload-ellipsis">{{ text }}</span>
          </a-tooltip>
          <span v-else>—</span>
        </span>
        <span slot="time" slot-scope="text">
          {{ formatTime(text) }}
        </span>
      </s-table>
    </a-card>
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import { wcsMessageQueuePage, wcsMessageQueueProcessNextNow } from '@/api/modular/wcs/WcsMessageQueue'

const EVENT_LABELS = {
  'Stacker.OtherInbound.ExecuteWarehouse': '其它入库·执行入库堆垛',
  'Stacker.OtherInbound.Redispatch': '其它入库·重发堆垛',
  'Stacker.OtherOutbound.ExecuteWarehouse': '其它出库·执行出库堆垛',
  'Stacker.OtherOutbound.Redispatch': '其它出库·重发堆垛',
  'Stacker.OtherOutbound.Dispatch': '其它出库·下发堆垛'
}

export default {
  components: { XCard, STable },
  data () {
    return {
      processNextLoading: false,
      selectedRowKeys: [],
      selectedRows: [],
      queryParam: {
        name: undefined,
        code: undefined
      },
      columns: [
        { title: '事件类型', dataIndex: 'eventType', scopedSlots: { customRender: 'eventType' }, width: 220 },
        { title: '资源 Id', dataIndex: 'resourceId', width: 280, ellipsis: true },
        { title: '载荷摘要', dataIndex: 'payloadJson', scopedSlots: { customRender: 'payload' } },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '错误信息', dataIndex: 'errorMessage', scopedSlots: { customRender: 'errorMessage' } },
        { title: '创建时间', dataIndex: 'createdTime', scopedSlots: { customRender: 'time' }, width: 168 },
        { title: '开始时间', dataIndex: 'startedTime', scopedSlots: { customRender: 'time' }, width: 168 },
        { title: '结束时间', dataIndex: 'finishedTime', scopedSlots: { customRender: 'time' }, width: 168 }
      ],
      loadData: (parameter) => {
        const q = {}
        if (this.queryParam.name) q.name = this.queryParam.name
        if (this.queryParam.code) q.code = this.queryParam.code
        return wcsMessageQueuePage(Object.assign(parameter, q)).then((res) => res.data)
      }
    }
  },
  methods: {
    processNextNow () {
      this.processNextLoading = true
      wcsMessageQueueProcessNextNow()
        .then((res) => {
          const ok = res && (res.success === true || res.Success === true)
          if (ok) {
            this.$message.success(res.message || res.Message || '已触发调度')
            this.$refs.table.refresh(false)
          } else {
            this.$message.error(res.message || res.Message || '触发失败')
          }
        })
        .catch((err) => {
          this.$message.error((err && err.message) || '触发失败')
        })
        .finally(() => {
          this.processNextLoading = false
        })
    },
    resetQuery () {
      this.queryParam = { name: undefined, code: undefined }
      this.$refs.table.refresh(true)
    },
    onSelectChange (selectedRowKeys, selectedRows) {
      this.selectedRowKeys = selectedRowKeys
      this.selectedRows = selectedRows
    },
    eventTypeLabel (type) {
      if (!type) return '—'
      return EVENT_LABELS[type] || type
    },
    statusColor (s) {
      const m = {
        '待执行': 'blue',
        '执行中': 'cyan',
        '已完成': 'green',
        '失败': 'red'
      }
      return m[s] || 'default'
    },
    formatTime (v) {
      if (!v) return '—'
      return v
    },
    payloadSummary (record) {
      const raw = record.payloadJson
      if (!raw) return '—'
      try {
        const o = JSON.parse(raw)
        const parts = []
        if (o.orderNo) parts.push(`单号 ${o.orderNo}`)
        if (o.outboundLocationOrdinal != null && o.outboundLocationTotal != null) {
          parts.push(`库位任务 ${o.outboundLocationOrdinal}/${o.outboundLocationTotal}`)
        }
        if (o.locationDisplay) parts.push(`库位 ${o.locationDisplay}`)
        if (o.outboundDetailLineCount != null && o.outboundDetailLineCount > 1) {
          parts.push(`${o.outboundDetailLineCount} 行明细`)
        }
        if (parts.length) return parts.join(' · ')
      } catch (e) {
        /* ignore */
      }
      return raw.length > 80 ? raw.slice(0, 80) + '…' : raw
    }
  }
}
</script>

<style scoped>
.payload-ellipsis {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
