<template>
  <div>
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
               <span slot="action" slot-scope="text, record">
          <a @click="printPicking(record.waveCode)">打印拣货单</a>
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
        title="波次详情（汇总拣货）"
        placement="right"
        width="60%"
        :visible="waveDetailVisible"
        :destroyOnClose="true"
        @close="closeWaveDetail"
      >
        <a-spin :spinning="waveDetailLoading">
          <template v-if="waveDetail">
            <a-descriptions bordered size="small" :column="1">
              <a-descriptions-item label="波次号">{{ waveDetail.wave }}</a-descriptions-item>
              <a-descriptions-item label="制单时间（最早）">{{ waveDetail.createdText }}</a-descriptions-item>
              <a-descriptions-item label="包含出库单">{{ waveDetail.ordersText }}</a-descriptions-item>
            </a-descriptions>
            <a-divider>按物料·库位汇总</a-divider>
            <a-table
              :columns="waveDetailColumns"
              :data-source="waveDetail.lines"
              row-key="__key"
              :pagination="false"
              size="small"
            />
            <p style="margin-top:12px;color:rgba(0,0,0,.45);font-size:12px">
              说明：数量为同一波次内按「物料 + 立体库拣货库位」合并后的汇总，用于总拣。
            </p>
          </template>
        </a-spin>
      </a-drawer>
    </a-card>
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import { wcsSowingWallOutboundWaveSummaryPage, wcsSowingWallOutboundPickingListByWave, wcsSowingWallOutboundDeleteWave } from '@/api/modular/wcs/WcsSowingWallOutbound'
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
      waveDetailColumns: [
        { title: '物料编码', dataIndex: 'materialCode', width: 110 },
        { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
        { title: '规格', dataIndex: 'specification', width: 100 },
        { title: '库位编码', dataIndex: 'locationCode', width: 110 },
        { title: '库位名称', dataIndex: 'locationName', ellipsis: true },
        { title: '拣货数量', dataIndex: 'quantity', width: 90 },
        { title: '单位', dataIndex: 'unit', width: 60 }
      ],
      columns: [
        { title: '波次号', dataIndex: 'waveCode', ellipsis: true, scopedSlots: { customRender: 'waveCode' } },
        { title: '出库单数', dataIndex: 'outboundCount', width: 100 },
        { title: '计划总数量', dataIndex: 'totalQuantity', width: 120 },
        { title: '最早制单', dataIndex: 'firstCreatedTime', width: 170, scopedSlots: { customRender: 'firstCreatedTime' } },
        { title: '最近制单', dataIndex: 'lastCreatedTime', width: 170, scopedSlots: { customRender: 'lastCreatedTime' } },
        { title: '操作', key: 'action', width: 200, scopedSlots: { customRender: 'action' } }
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
              lastCreatedTime: r.lastCreatedTime != null ? r.lastCreatedTime : r.LastCreatedTime
            }))
          }
          return page
        })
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
        const res = await wcsSowingWallOutboundPickingListByWave(code)
        if (!res.success || !res.data) {
          this.$message.error(res.message || '获取波次详情失败')
          this.closeWaveDetail()
          return
        }
        const d = res.data
        const linesRaw = d.lines || d.Lines || []
        const orderNos = d.outboundOrderNos || d.OutboundOrderNos || []
        const created = d.createdTime || d.CreatedTime
        const wave = d.waveCode || d.WaveCode || code
        const lines = linesRaw.map((line, i) => ({
          __key: i,
          materialCode: line.materialCode != null ? line.materialCode : line.MaterialCode,
          materialName: line.materialName != null ? line.materialName : line.MaterialName,
          specification: line.specification != null ? line.specification : line.Specification,
          locationCode: line.locationCode != null ? line.locationCode : line.LocationCode,
          locationName: line.locationName != null ? line.locationName : line.LocationName,
          quantity: line.quantity != null ? line.quantity : line.Quantity,
          unit: line.unit != null ? line.unit : line.Unit
        }))
        this.waveDetail = {
          wave,
          createdText: created ? moment(created).format('YYYY-MM-DD HH:mm:ss') : '—',
          ordersText: orderNos.length ? orderNos.join('、') : '—',
          lines
        }
      } catch (e) {
        this.$message.error(e.message || '获取波次详情失败')
        this.closeWaveDetail()
      } finally {
        this.waveDetailLoading = false
      }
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
    async printPicking (waveCode) {
      if (!waveCode) return
      try {
        const res = await wcsSowingWallOutboundPickingListByWave(waveCode)
        if (!res.success || !res.data) {
          this.$message.error(res.message || '获取拣货单失败')
          return
        }
        const d = res.data
        const lines = d.lines || d.Lines || []
        const orderNos = d.outboundOrderNos || d.OutboundOrderNos || []
        const created = d.createdTime || d.CreatedTime
        const wave = d.waveCode || d.WaveCode || waveCode
        const rowsHtml = lines.map((line) => {
          const mc = line.materialCode != null ? line.materialCode : line.MaterialCode
          const mn = line.materialName != null ? line.materialName : line.MaterialName
          const spec = line.specification != null ? line.specification : line.Specification
          const lc = line.locationCode != null ? line.locationCode : line.LocationCode
          const ln = line.locationName != null ? line.locationName : line.LocationName
          const qty = line.quantity != null ? line.quantity : line.Quantity
          const u = line.unit != null ? line.unit : line.Unit
          return `<tr><td>${mc || ''}</td><td>${mn || ''}</td><td>${spec || ''}</td><td>${lc || ''}</td><td>${ln || ''}</td><td style="text-align:right">${qty}</td><td>${u || ''}</td></tr>`
        }).join('')
        const html = `
          <div class="wcs-picking-print">
            <h2 style="text-align:center">播种墙出库 — 汇总拣货单</h2>
            <p><strong>波次号：</strong>${wave}</p>
            <p><strong>制单时间（最早）：</strong>${created ? moment(created).format('YYYY-MM-DD HH:mm:ss') : '-'}</p>
            <p><strong>包含出库单：</strong>${orderNos.length ? orderNos.join('、') : '-'}</p>
            <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;margin-top:12px;font-size:13px">
              <thead><tr>
                <th>物料编码</th><th>物料名称</th><th>规格</th><th>库位编码</th><th>库位名称</th><th>拣货数量</th><th>单位</th>
              </tr></thead>
              <tbody>${rowsHtml || '<tr><td colspan="7" style="text-align:center">无明细</td></tr>'}</tbody>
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
      } catch (e) {
        this.$message.error(e.message || '打印失败')
      }
    }
  }
}
</script>
