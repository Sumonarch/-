<template>
  <a-modal
    title="播种墙出库 — 播种作业"
    width="900px"
    :visible="visible"
    :footer="null"
    @cancel="handleCancel"
  >
    <a-spin :spinning="loading">
      <div v-if="order">
        <a-descriptions size="small" bordered :column="2">
          <a-descriptions-item label="出库单号">{{ order.orderCode || order.orderNo }}</a-descriptions-item>
          <a-descriptions-item label="波次号">{{ (order.waveCode || order.WaveCode) || '—' }}</a-descriptions-item>
        </a-descriptions>

        <div style="margin-top: 16px;" v-if="pendingWaveBeforeSowing">
          <a-alert
            type="warning"
            show-icon
            message="请先在列表中「生成波次」或加入已有波次，再开始播种；波次用于多订单分拣编组，与审核结果独立。"
          />
        </div>

        <div style="margin-top: 16px;" v-else-if="needsStartSowing">
          <a-alert
            type="info"
            show-icon
            message="审核已完成、库存已扣减。请点击「开始播种」，再扫码亮灯与确认投放到格口。"
          />
          <a-button type="primary" style="margin-top: 12px;" @click="startSowing" :loading="actionLoading">
            开始播种
          </a-button>
        </div>

        <template v-else-if="canOperateSow">
          <a-alert
            v-if="order.status === '播种完成'"
            style="margin-top: 12px;"
            type="success"
            show-icon
            message="本单已全部播完，请在列表「更多」中点击「确认出库」完成流程。"
          />
          <template v-if="order.status === '播种中'">
            <div style="margin-top: 16px; display: flex; gap: 8px; flex-wrap: wrap;">
              <a-input
                v-model="materialCode"
                placeholder="扫描或输入物料编码"
                style="width: 260px;"
                @keyup.enter="loadHints"
              />
              <a-button type="default" @click="loadHints" :loading="hintLoading">查询格口</a-button>
              <a-button type="primary" @click="lightPorts" :loading="lightLoading" :disabled="!hints.length">亮灯</a-button>
            </div>

            <a-table
              style="margin-top: 12px;"
              :columns="hintColumns"
              :data-source="hints"
              row-key="detailId"
              size="small"
              :pagination="false"
            >
              <template slot="confirmQty" slot-scope="text, row">
                <a-input-number
                  v-model="row._confirmQty"
                  :min="0.0001"
                  :max="row.remainingQuantity"
                  style="width: 120px;"
                />
              </template>
              <template slot="action" slot-scope="text, row">
                <a @click="confirmRow(row)">确认投放</a>
              </template>
            </a-table>
          </template>
        </template>

        <a-alert
          v-else
          style="margin-top: 16px;"
          type="warning"
          show-icon
          message="当前状态不可播种：请先审核，或本单已出库。"
        />
      </div>
    </a-spin>
  </a-modal>
</template>

<script>
import {
  wcsSowingWallOutboundStartSowing,
  wcsSowingWallOutboundGetSowingHints,
  wcsSowingWallOutboundLightSowingPorts,
  wcsSowingWallOutboundConfirmSow,
  wcsSowingWallOutboundGetById
} from '@/api/modular/wcs/WcsSowingWallOutbound'

export default {
  name: 'SowingWallOutboundSowingForm',
  data () {
    return {
      visible: false,
      loading: false,
      actionLoading: false,
      hintLoading: false,
      lightLoading: false,
      order: null,
      materialCode: '',
      hints: [],
      hintColumns: [
        { title: '格口', dataIndex: 'portCode', key: 'portCode' },
        { title: '计划', dataIndex: 'plannedQuantity', key: 'plannedQuantity' },
        { title: '已播', dataIndex: 'sowedQuantity', key: 'sowedQuantity' },
        { title: '待播', dataIndex: 'remainingQuantity', key: 'remainingQuantity' },
        { title: '本次确认', key: 'confirmQty', scopedSlots: { customRender: 'confirmQty' } },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 100 }
      ]
    }
  },
  computed: {
    hasWaveCode () {
      const w = this.order && (this.order.waveCode || this.order.WaveCode)
      return !!(w && String(w).trim())
    },
    pendingWaveBeforeSowing () {
      const s = this.order && this.order.status
      const audited = s === '已审核' || s === '1'
      return audited && !this.hasWaveCode
    },
    needsStartSowing () {
      const s = this.order && this.order.status
      const audited = s === '已审核' || s === '1'
      return audited && this.hasWaveCode
    },
    canOperateSow () {
      const s = this.order && this.order.status
      return s === '播种中' || s === '播种完成'
    }
  },
  methods: {
    show (record) {
      this.visible = true
      this.order = {
        ...record,
        orderCode: record.orderCode || record.orderNo,
        waveCode: record.waveCode != null ? record.waveCode : record.WaveCode,
        status: this.normalizeStatus(record.status)
      }
      this.materialCode = ''
      this.hints = []
    },
    normalizeStatus (s) {
      if (s === '0') return '待处理'
      if (s === '1') return '已审核'
      return s
    },
    handleCancel () {
      this.visible = false
      this.order = null
      this.$emit('close')
    },
    async startSowing () {
      if (!this.order || !this.order.id) return
      this.actionLoading = true
      try {
        const res = await wcsSowingWallOutboundStartSowing({ id: this.order.id })
        if (res.success) {
          this.$message.success('已开始播种')
          this.order.status = '播种中'
          this.$emit('ok')
        } else {
          this.$message.error(res.message || '操作失败')
        }
      } catch (e) {
        this.$message.error(e.message || '请求失败')
      } finally {
        this.actionLoading = false
      }
    },
    async loadHints () {
      if (!this.materialCode || !this.materialCode.trim()) {
        this.$message.warning('请输入物料编码')
        return
      }
      if (!this.order || !this.order.id) return
      this.hintLoading = true
      try {
        const res = await wcsSowingWallOutboundGetSowingHints({
          orderId: this.order.id,
          materialCode: this.materialCode.trim()
        })
        if (res.success && res.data) {
          this.hints = res.data.map(h => ({
            ...h,
            detailId: h.detailId != null ? h.detailId : h.DetailId,
            plannedQuantity: h.plannedQuantity != null ? h.plannedQuantity : h.PlannedQuantity,
            sowedQuantity: h.sowedQuantity != null ? h.sowedQuantity : h.SowedQuantity,
            remainingQuantity: h.remainingQuantity != null ? h.remainingQuantity : h.RemainingQuantity,
            portCode: h.portCode != null ? h.portCode : h.PortCode,
            _confirmQty: (h.remainingQuantity != null ? h.remainingQuantity : h.RemainingQuantity)
          }))
          if (!this.hints.length) {
            this.$message.info('该物料无待播明细或已全部完成')
          }
        } else {
          this.$message.error(res.message || '查询失败')
        }
      } catch (e) {
        this.$message.error(e.message || '查询失败')
      } finally {
        this.hintLoading = false
      }
    },
    async lightPorts () {
      if (!this.hints.length) {
        this.$message.warning('请先查询格口')
        return
      }
      this.lightLoading = true
      try {
        const res = await wcsSowingWallOutboundLightSowingPorts({
          orderId: this.order.id,
          materialCode: this.materialCode.trim()
        })
        if (res.success) {
          this.$message.success('亮灯指令已发送')
        } else {
          this.$message.error(res.message || '亮灯失败')
        }
      } catch (e) {
        this.$message.error(e.message || '亮灯失败')
      } finally {
        this.lightLoading = false
      }
    },
    async confirmRow (row) {
      const qty = row._confirmQty
      if (!qty || qty <= 0) {
        this.$message.warning('请填写本次确认数量')
        return
      }
      if (qty > row.remainingQuantity) {
        this.$message.warning('超过待播数量')
        return
      }
      this.loading = true
      try {
        const res = await wcsSowingWallOutboundConfirmSow({
          orderId: this.order.id,
          detailId: row.detailId,
          quantity: qty
        })
        if (res.success) {
          this.$message.success('确认成功')
          this.$emit('ok')
          try {
            const detail = await wcsSowingWallOutboundGetById({ id: this.order.id })
            if (detail.success && detail.data) {
              this.order.status = this.normalizeStatus(detail.data.status)
            }
          } catch (e) { /* ignore */ }
          await this.loadHints()
          if (this.hints.length === 0) {
            this.$message.info('该物料已播完，可继续扫下一物料。')
          }
        } else {
          this.$message.error(res.message || '确认失败')
        }
      } catch (e) {
        this.$message.error(e.message || '确认失败')
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
