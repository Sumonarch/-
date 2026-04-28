<template>
  <div>
    <a-alert
      type="info"
      show-icon
      style="margin-bottom: 12px"
      message="播种墙出库作业顺序"
      description="待处理出库单可分入波次并打印汇总拣货单（可登记打印时间）→ 实物总拣回边线（可登记总拣完成及 PDA 行确认）→ 各单依次审核出库扣账 → 开始播种与格口分播 → 播种完成后确认出库。标准「出库单」菜单为直拣流程；本页专注波次与播种墙。"
    />
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="波次号">
                <a-input v-model="queryParam.waveCode" allow-clear placeholder="模糊匹配" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              <a-button style="margin-left: 8px" @click="() => queryParam = {}">重置</a-button>
              <a-button style="margin-left: 8px" @click="openAutoWaveModal">自动组波建议</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false" title="播种出库波次列表">
      <s-table
        ref="table"
        :columns="columns"
        :data="loadData"
        :rowKey="(record) => record.waveCode"
        :scroll="{ x: 1520 }"
        :pagination="{
          pageSizeOptions: ['10', '20', '50', '100'],
          showSizeChanger: true,
          pageSize: 20,
          showTotal: (total) => `共 ${total} 条`
        }"
      >
        <span slot="firstCreatedTime" slot-scope="text">
          {{ formatTime(text) }}
        </span>
        <span slot="lastCreatedTime" slot-scope="text">
          {{ formatTime(text) }}
        </span>
        <span slot="waveCode" slot-scope="text">
          <a v-if="text" @click.stop="openWaveDetail(text)">{{ text }}</a>
          <span v-else>—</span>
        </span>
        <span slot="orderNosPreview" slot-scope="text">
          <a-tooltip v-if="text" :title="text">
            <span style="max-width:200px;display:inline-block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom">{{ text }}</span>
          </a-tooltip>
          <span v-else>—</span>
        </span>
        <span slot="mergeLinePickingProgressPercent" slot-scope="text">
          <span v-if="text != null && text !== ''">{{ text }}%</span>
          <span v-else>—</span>
        </span>
        <span slot="pickingListPrintedTime" slot-scope="text">
          {{ formatTime(text) }}
        </span>
        <span slot="pickingCompletedTime" slot-scope="text">
          {{ formatTime(text) }}
        </span>
        <span slot="action" slot-scope="text, record">
          <a @click="printPicking(record.waveCode)">打印拣货单</a>
          <a-divider type="vertical" />
          <a @click="recordPickingPrintedOnly(record.waveCode)">登记打印</a>
          <a-divider type="vertical" />
          <a @click="openCompleteModal(record.waveCode)">总拣完成</a>
          <a-divider type="vertical" />
          <a-popconfirm
            placement="left"
            title="将清空该波次下所有出库单的波次号（不删单据）。须全部为「待处理」，否则将失败。确定删除？"
            ok-text="删除"
            ok-type="danger"
            @confirm="deleteWave(record.waveCode)"
          >
            <a style="color:#f5222d">删除波次</a>
          </a-popconfirm>
        </span>
      </s-table>
      <a-drawer
        title="波次详情（出库单 + 汇总拣货）"
        placement="right"
        width="70%"
        :visible="waveDetailVisible"
        :destroyOnClose="true"
        @close="closeWaveDetail"
      >
        <a-spin :spinning="waveDetailLoading">
          <template v-if="waveDetail">
            <a-descriptions bordered size="small" :column="1">
              <a-descriptions-item label="波次号">{{ waveDetail.wave }}</a-descriptions-item>
              <a-descriptions-item label="拣货单登记打印">{{ waveDetail.pickingListPrinted }}</a-descriptions-item>
              <a-descriptions-item label="总拣交接完成">{{ waveDetail.pickingCompleted }}</a-descriptions-item>
              <a-descriptions-item label="整条波次行进度">{{ waveDetail.mergePct }}</a-descriptions-item>
            </a-descriptions>
            <a-divider>波次内含出库单</a-divider>
            <a-table
              :columns="orderBriefColumns"
              :data-source="waveDetail.orders"
              row-key="id"
              :pagination="false"
              size="small"
              style="margin-bottom:16px"
            />
            <a-divider>按物料·容器·库位汇总</a-divider>
            <a-table
              :columns="waveDetailColumns"
              :data-source="waveDetail.lines"
              row-key="__key"
              :pagination="false"
              size="small"
            />
            <p style="margin-top:12px;color:rgba(0,0,0,.45);font-size:12px">
              数量为同一波次内按「物料 + 立体库拣货库位 + 容器/托盘」合并汇总（出库审核后解析的拣选容器码）。实拣数量为 PDA/登记进度，不改变库存。
            </p>
          </template>
        </a-spin>
      </a-drawer>

      <a-modal
        title="登记总拣完成（班前后交接）"
        :visible="completeModal.visible"
        :confirmLoading="completeModal.loading"
        ok-text="确认"
        @ok="submitCompleteModal"
        @cancel="completeModal.visible = false"
      >
        <a-input v-model="completeModal.remark" type="textarea" :rows="3" placeholder="备注（可选）" />
      </a-modal>

      <a-modal
        title="自动组波建议"
        width="760px"
        :visible="autoWave.visible"
        :confirmLoading="autoWave.loading"
        ok-text="按选中批次生成波次"
        @ok="submitAutoWaveCreate"
        @cancel="autoWave.visible = false"
      >
        <a-form layout="inline" style="margin-bottom:12px">
          <a-form-item label="每波至多单数">
            <a-input-number v-model="autoWave.maxOrders" :min="2" :max="200" />
          </a-form-item>
          <a-form-item label="客户（可选）">
            <a-input v-model="autoWave.customer" allow-clear placeholder="留空=全部客户" style="width:180px" />
          </a-form-item>
          <a-form-item>
            <a-checkbox v-model="autoWave.sameOutboundDateOnly">同一出库日才同组</a-checkbox>
          </a-form-item>
          <a-form-item>
            <a-button type="primary" :loading="autoWave.refreshing" @click="loadAutoWaveSuggestions">刷新建议</a-button>
          </a-form-item>
        </a-form>
        <a-table
          :columns="autoWaveColumns"
          :data-source="autoWave.rows"
          row-key="rowKey"
          :pagination="false"
          size="small"
          :row-selection="{ type: 'radio', selectedRowKeys: autoWave.selectedKeys, onChange: onAutoWaveSelectionChange }"
        />
        <p style="margin-top:8px;color:rgba(0,0,0,.45);font-size:12px">说明：仅针对「待处理」且未分波次的播种出库单；生成后请在列表中继续审核与播种作业。</p>
      </a-modal>
    </a-card>
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import {
  wcsSowingWallOutboundWaveSummaryPage,
  wcsSowingWallOutboundPickingListByWave,
  wcsSowingWallOutboundDeleteWave,
  wcsSowingWallOutboundRecordPickingListPrinted,
  wcsSowingWallOutboundConfirmWavePickingCompleted,
  wcsSowingWallOutboundWaveOperationalDetail,
  wcsSowingWallOutboundAutoWaveSuggestions,
  wcsSowingWallOutboundCreateWave
} from '@/api/modular/wcs/WcsSowingWallOutbound'
import moment from 'moment'

export default {
  name: 'WcsSowingWallOutboundWaveIndex',
  components: { STable, XCard },
  data () {
    return {
      queryParam: {},
      waveDetailVisible: false,
      waveDetailLoading: false,
      waveDetail: null,
      orderBriefColumns: [
        { title: '出库单号', dataIndex: 'orderNo', width: 160 },
        { title: '状态', dataIndex: 'status', width: 100 },
        { title: '总数量', dataIndex: 'totalQuantity', width: 90 }
      ],
      waveDetailColumns: [
        { title: '物料编码', dataIndex: 'materialCode', width: 110 },
        { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
        { title: '规格', dataIndex: 'specification', width: 100 },
        { title: '容器/托盘', dataIndex: 'pickPalletCode', width: 120, ellipsis: true },
        { title: '库位编码', dataIndex: 'locationCode', width: 110 },
        { title: '库位名称', dataIndex: 'locationName', ellipsis: true },
        { title: '计划汇总', dataIndex: 'plannedQuantity', width: 84 },
        { title: '实拣登记', dataIndex: 'pickedQuantity', width: 84 },
        { title: '单位', dataIndex: 'unit', width: 60 }
      ],
      columns: [
        { title: '波次号', dataIndex: 'waveCode', ellipsis: true, width: 156, scopedSlots: { customRender: 'waveCode' } },
        { title: '出库单号预览', dataIndex: 'orderNosPreview', ellipsis: true, width: 200, scopedSlots: { customRender: 'orderNosPreview' } },
        { title: '单数', dataIndex: 'outboundCount', width: 72 },
        { title: '待审核', dataIndex: 'pendingAuditCount', width: 72 },
        { title: '已审+', dataIndex: 'postAuditOutboundCount', width: 72 },
        { title: '行进度%', width: 88, dataIndex: 'mergeLinePickingProgressPercent', scopedSlots: { customRender: 'mergeLinePickingProgressPercent' } },
        { title: '计划总数量', dataIndex: 'totalQuantity', width: 100 },
        { title: '登记打印', dataIndex: 'pickingListPrintedTime', width: 158, scopedSlots: { customRender: 'pickingListPrintedTime' } },
        { title: '总拣完成', dataIndex: 'pickingCompletedTime', width: 158, scopedSlots: { customRender: 'pickingCompletedTime' } },
        { title: '最早制单', dataIndex: 'firstCreatedTime', width: 158, scopedSlots: { customRender: 'firstCreatedTime' } },
        { title: '最近制单', dataIndex: 'lastCreatedTime', width: 158, scopedSlots: { customRender: 'lastCreatedTime' } },
        { title: '操作', key: 'action', fixed: 'right', width: 320, scopedSlots: { customRender: 'action' } }
      ],
      loadData: (parameter) => {
        return wcsSowingWallOutboundWaveSummaryPage(Object.assign(parameter, this.queryParam)).then((res) => {
          const page = res && res.data
          if (!page) {
            return { rows: [], totalRows: 0, pageNo: parameter.pageNo || 1, totalPage: 0 }
          }
          if (page.rows && page.rows.length) {
            page.rows = page.rows.map((r) => ({
              waveCode: r.waveCode != null ? r.waveCode : r.WaveCode,
              outboundCount: r.outboundCount != null ? r.outboundCount : r.OutboundCount,
              totalQuantity: r.totalQuantity != null ? r.totalQuantity : r.TotalQuantity,
              firstCreatedTime: r.firstCreatedTime != null ? r.firstCreatedTime : r.FirstCreatedTime,
              lastCreatedTime: r.lastCreatedTime != null ? r.lastCreatedTime : r.LastCreatedTime,
              pendingAuditCount: r.pendingAuditCount != null ? r.pendingAuditCount : r.PendingAuditCount,
              postAuditOutboundCount: r.postAuditOutboundCount != null ? r.postAuditOutboundCount : r.PostAuditOutboundCount,
              orderNosPreview: r.orderNosPreview != null ? r.orderNosPreview : r.OrderNosPreview,
              pickingListPrintedTime: r.pickingListPrintedTime != null ? r.pickingListPrintedTime : r.PickingListPrintedTime,
              pickingCompletedTime: r.pickingCompletedTime != null ? r.pickingCompletedTime : r.PickingCompletedTime,
              mergeLinePickingProgressPercent:
                r.mergeLinePickingProgressPercent != null ? r.mergeLinePickingProgressPercent : r.MergeLinePickingProgressPercent
            }))
          }
          return page
        })
      },
      completeModal: { visible: false, waveCode: '', remark: '', loading: false },
      autoWaveColumns: [
        { title: '分组', dataIndex: 'groupLabel', ellipsis: true },
        { title: '说明', dataIndex: 'hint', ellipsis: true },
        { title: '本批单数', dataIndex: 'n', width: 88 }
      ],
      autoWave: {
        visible: false,
        loading: false,
        refreshing: false,
        maxOrders: 40,
        customer: '',
        sameOutboundDateOnly: false,
        rows: [],
        selectedKeys: [],
        selectedRow: null
      }
    }
  },
  methods: {
    closeWaveDetail () {
      this.waveDetailVisible = false
      this.waveDetail = null
    },
    async openWaveDetail (waveCode) {
      const code = (waveCode || '').trim()
      if (!code) return
      this.waveDetailVisible = true
      this.waveDetailLoading = true
      this.waveDetail = null
      try {
        const res = await wcsSowingWallOutboundWaveOperationalDetail({ waveCode: code })
        if (!res.success || !res.data) {
          this.$message.error(res.message || '获取波次详情失败')
          this.closeWaveDetail()
          return
        }
        const d = res.data
        const merge = d.pickingMerge || d.PickingMerge
        const linesRaw = (merge.lines || merge.Lines) || []
        const pm = merge
        const lines = linesRaw.map((line, i) => ({
          __key: `${i}_${line.pickPalletCode != null ? line.pickPalletCode : (line.PickPalletCode != null ? line.PickPalletCode : '')}_${line.materialCode || line.MaterialCode}_${line.locationCode || line.LocationCode}`,
          materialCode: line.materialCode != null ? line.materialCode : line.MaterialCode,
          materialName: line.materialName != null ? line.materialName : line.MaterialName,
          specification: line.specification != null ? line.specification : line.Specification,
          pickPalletCode: (() => {
            const pc = line.pickPalletCode != null ? line.pickPalletCode : line.PickPalletCode
            if (pc !== null && pc !== undefined && String(pc).trim() !== '') return String(pc).trim()
            return '—'
          })(),
          locationCode: line.locationCode != null ? line.locationCode : line.LocationCode,
          locationName: line.locationName != null ? line.locationName : line.LocationName,
          plannedQuantity:
            line.plannedQuantity != null ? line.plannedQuantity : (line.quantity != null ? line.quantity : line.Quantity),
          pickedQuantity: line.pickedQuantity != null ? line.pickedQuantity : line.PickedQuantity,
          unit: line.unit != null ? line.unit : line.Unit
        }))
        const ordersRaw = d.orders || d.Orders || []
        const orders = ordersRaw.map((o) => ({
          id: o.id != null ? o.id : o.Id,
          orderNo: o.orderNo != null ? o.orderNo : o.OrderNo,
          status: o.status != null ? o.status : o.Status,
          totalQuantity: o.totalQuantity != null ? o.totalQuantity : o.TotalQuantity
        }))
        const wave = merge.waveCode || merge.WaveCode || code
        const mergePctRaw = pm.mergeLinePickingProgressPercent || pm.MergeLinePickingProgressPercent
        const mergePct =
          mergePctRaw != null ? `${mergePctRaw}%` : '—'
        this.waveDetail = {
          wave,
          pickingListPrinted: this.fmtOptTime(pm.pickingListPrintedTime || pm.PickingListPrintedTime),
          pickingCompleted: this.fmtOptTime(pm.pickingCompletedTime || pm.PickingCompletedTime),
          mergePct,
          orders,
          ordersText: orders.map((x) => x.orderNo).filter(Boolean).join('、'),
          lines
        }
      } catch (e) {
        this.$message.error(e.message || '获取波次详情失败')
        this.closeWaveDetail()
      } finally {
        this.waveDetailLoading = false
      }
    },
    fmtOptTime (t) {
      if (!t) return '—'
      return moment(t).format('YYYY-MM-DD HH:mm:ss')
    },
    formatTime (v) {
      if (!v) return '—'
      return moment(v).format('YYYY-MM-DD HH:mm:ss')
    },
    async deleteWave (waveCode) {
      const code = (waveCode || '').trim()
      if (!code) return
      try {
        const res = await wcsSowingWallOutboundDeleteWave({ waveCode: code })
        if (res.success) {
          this.$message.success(res.message || '已删除波次')
          this.$refs.table.refresh(true)
        } else {
          this.$message.error(res.message || '删除失败')
        }
      } catch (e) {
        this.$message.error(e.message || '删除失败')
      }
    },
    async registerPrintedSilent (wave) {
      const code = (wave || '').trim()
      if (!code) return
      await wcsSowingWallOutboundRecordPickingListPrinted({ waveCode: code }).catch(() => {})
    },
    async recordPickingPrintedOnly (waveCode) {
      try {
        const res = await wcsSowingWallOutboundRecordPickingListPrinted({ waveCode: (waveCode || '').trim() })
        if (res.success !== false) {
          this.$message.success('已登记拣货单打印时间')
          this.$refs.table.refresh(true)
        } else {
          this.$message.error(res.message || '登记失败')
        }
      } catch (e) {
        this.$message.error(e.message || '登记失败')
      }
    },
    openCompleteModal (waveCode) {
      this.completeModal = { visible: true, waveCode: (waveCode || '').trim(), remark: '', loading: false }
    },
    async submitCompleteModal () {
      const wc = this.completeModal.waveCode
      if (!wc) return
      this.completeModal.loading = true
      try {
        const res = await wcsSowingWallOutboundConfirmWavePickingCompleted({
          waveCode: wc,
          remark: this.completeModal.remark || ''
        })
        if (res.success !== false) {
          this.$message.success(res.message || '已确认波次总拣完成')
          this.completeModal.visible = false
          this.$refs.table.refresh(true)
        } else {
          this.$message.error(res.message || '操作失败')
        }
      } catch (e) {
        this.$message.error(e.message || '操作失败')
      } finally {
        this.completeModal.loading = false
      }
    },
    async printPicking (waveCode) {
      if (!waveCode) return
      try {
        const res = await wcsSowingWallOutboundPickingListByWave(waveCode)
        if (!res.success || !res.data) {
          this.$message.error(res.message || '获取拣货单失败')
          return
        }
        await this.registerPrintedSilent(res.data.waveCode || res.data.WaveCode || waveCode)
        const d = res.data
        const lines = d.lines || d.Lines || []
        const orderNos = d.outboundOrderNos || d.OutboundOrderNos || []
        const created = d.createdTime || d.CreatedTime
        const wave = d.waveCode || d.WaveCode || waveCode
        const rowsHtml = lines
          .map((line) => {
            const mc = line.materialCode != null ? line.materialCode : line.MaterialCode
            const mn = line.materialName != null ? line.materialName : line.MaterialName
            const spec = line.specification != null ? line.specification : line.Specification
            const pc = line.pickPalletCode != null ? line.pickPalletCode : line.PickPalletCode
            const pcText = pc != null && String(pc).trim() !== '' ? String(pc).trim() : '—'
            const lc = line.locationCode != null ? line.locationCode : line.LocationCode
            const ln = line.locationName != null ? line.locationName : line.LocationName
            const qty = line.quantity != null ? line.quantity : line.Quantity
            const u = line.unit != null ? line.unit : line.Unit
            return `<tr><td>${mc || ''}</td><td>${mn || ''}</td><td>${spec || ''}</td><td>${pcText}</td><td>${lc || ''}</td><td>${ln || ''}</td><td style="text-align:right">${qty}</td><td>${u || ''}</td></tr>`
          })
          .join('')
        const html = `
          <div class="wcs-picking-print">
            <h2 style="text-align:center">播种墙出库 — 汇总拣货单</h2>
            <p><strong>波次号：</strong>${wave}</p>
            <p><strong>制单时间（最早）：</strong>${created ? moment(created).format('YYYY-MM-DD HH:mm:ss') : '-'}</p>
            <p><strong>包含出库单：</strong>${orderNos.length ? orderNos.join('、') : '-'}</p>
            <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;margin-top:12px;font-size:13px">
              <thead><tr>
                <th>物料编码</th><th>物料名称</th><th>规格</th><th>容器/托盘</th><th>库位编码</th><th>库位名称</th><th>拣货数量</th><th>单位</th>
              </tr></thead>
              <tbody>${rowsHtml || '<tr><td colspan="8" style="text-align:center">无明细</td></tr>'}</tbody>
            </table>
          </div>`
        const w = window.open('', '_blank')
        if (w) {
          w.document.write(`<!DOCTYPE html><html><head><title>拣货单 ${wave}</title></head><body>${html}</body></html>`)
          w.document.close()
          w.focus()
          w.print()
        } else {
          this.$message.warning('请允许弹出窗口以打印')
        }
        this.$refs.table.refresh(true)
      } catch (e) {
        this.$message.error(e.message || '打印失败')
      }
    },
    openAutoWaveModal () {
      this.autoWave.visible = true
      this.autoWave.selectedKeys = []
      this.autoWave.selectedRow = null
      this.loadAutoWaveSuggestions()
    },
    onAutoWaveSelectionChange (keys, rows) {
      this.autoWave.selectedKeys = keys
      this.autoWave.selectedRow = rows && rows.length ? rows[0] : null
    },
    async loadAutoWaveSuggestions () {
      this.autoWave.refreshing = true
      try {
        const res = await wcsSowingWallOutboundAutoWaveSuggestions({
          maxOrdersPerSuggestedWave: this.autoWave.maxOrders || 40,
          customer: (this.autoWave.customer || '').trim() || null,
          sameOutboundDateOnly: !!this.autoWave.sameOutboundDateOnly
        })
        const groups = (res.data && (res.data.groups || res.data.Groups)) || []
        this.autoWave.rows = groups.map((g, idx) => {
          const outboundIds = g.outboundIds || g.OutboundIds || []
          return {
            rowKey: `g_${idx}_${(g.groupLabel || g.GroupLabel || '').slice(0, 8)}`,
            groupLabel: g.groupLabel != null ? g.groupLabel : g.GroupLabel,
            hint: g.hint != null ? g.hint : g.Hint,
            n: outboundIds.length,
            outboundIds
          }
        })
        if (this.autoWave.rows.length > 0) {
          const first = this.autoWave.rows[0]
          this.autoWave.selectedKeys = [first.rowKey]
          this.autoWave.selectedRow = first
        }
      } catch (e) {
        this.$message.error(e.message || '加载建议失败')
        this.autoWave.rows = []
      } finally {
        this.autoWave.refreshing = false
      }
    },
    async submitAutoWaveCreate () {
      const row = this.autoWave.selectedRow
      if (!row || !row.outboundIds || !row.outboundIds.length) {
        this.$message.warning('请选择一个建议批次')
        return
      }
      this.autoWave.loading = true
      try {
        const res = await wcsSowingWallOutboundCreateWave({
          outboundOrderIds: row.outboundIds
        })
        if (res.success && res.data) {
          const wc = res.data.waveCode || res.data.WaveCode
          this.$message.success(wc ? `波次已生成：${wc}` : '波次已生成')
          this.autoWave.visible = false
          this.queryParam.waveCode = wc || ''
          this.$refs.table.refresh(true)
        } else {
          this.$message.error(res.message || '生成波次失败')
        }
      } catch (e) {
        this.$message.error(e.message || '生成波次失败')
      } finally {
        this.autoWave.loading = false
      }
    }
  }
}
</script>
