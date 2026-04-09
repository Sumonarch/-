<template>
  <div>
    <x-card >
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="物料编码">
                <a-input v-model="queryParam.materialCode" allow-clear placeholder="请输入物料编码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="物料名称">
                <a-input v-model="queryParam.materialName" allow-clear placeholder="请输入物料名称" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="库位编码">
                <a-input v-model="queryParam.locationCode" allow-clear placeholder="请输入库位编码" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="48" style="margin-top: 16px;">
            <a-col :md="8" :sm="24">
              <a-form-item label="库区">
                <a-input v-model="queryParam.area" allow-clear placeholder="请输入库区" />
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
      <s-table ref="table" :columns="summaryColumns" :data="loadSummaryData" :alert="options.alert" :rowKey="(record) => record.id"
        :rowSelection="options.rowSelection"
        :pagination="{
          pageSizeOptions: ['10', '50', '100', '200', '500'],
          showSizeChanger: true,
          pageSize: 10,
          showTotal: (total) => `共 ${total} 条`
        }"
      >
        <template slot="materialCode" slot-scope="text, record">
          <a @click="openDetail(record)">{{ text }}</a>
        </template>
        <template slot="operator" >
          <a-button
            type="primary"
            icon="download"
            @click="handleExport"
            title="导出当前查询条件下的所有数据（请先点击查询筛选数据）"
          >
            导出全部
          </a-button>
          <a-button
            disabled
            title="按物料汇总模式下请使用「导出全部」"
            icon="download"
            type="primary"
            style="margin-left: 10px"
          >
            选择导出
          </a-button>
        </template>
      </s-table>
    </a-card>

    <a-drawer
      :title="detailModalTitle"
      placement="right"
      :width="detailDrawerWidth"
      :visible="detailVisible"
      :destroyOnClose="true"
      wrapClassName="wcs-inventory-detail-drawer"
      :bodyStyle="{ paddingTop: '8px' }"
      @close="closeDetail"
    >
      <a-tabs v-model="detailModalTab">
        <a-tab-pane key="inventory" tab="库位库存明细">
          <p style="margin-bottom: 12px; color: rgba(0,0,0,.45); font-size: 13px;">
            以下为该物料在各库位上的库存明细（与主列表筛选无关）。
          </p>
          <s-table
            v-if="detailVisible && detailMaterialId"
            ref="detailTable"
            :columns="detailColumns"
            :data="loadDetailData"
            :rowKey="(record) => record.id"
            :pagination="{
              pageSizeOptions: ['10', '50', '100', '200'],
              showSizeChanger: true,
              pageSize: 10,
              showTotal: (total) => `共 ${total} 条`
            }"
          />
        </a-tab-pane>
        <a-tab-pane key="flow" tab="库存流水">
          <p style="margin-bottom: 12px; color: rgba(0,0,0,.45); font-size: 13px;">
            该物料的库存变动流水记录。
          </p>
          <s-table
            v-if="detailVisible && detailMaterialId && detailModalTab === 'flow'"
            ref="flowTable"
            :columns="stockFlowColumns"
            :data="loadStockFlowData"
            :rowKey="(record) => record.id"
            :scroll="{ x: 2200 }"
            :pagination="{
              pageSizeOptions: ['10', '50', '100', '200'],
              showSizeChanger: true,
              pageSize: 10,
              showTotal: (total) => `共 ${total} 条`
            }"
          >
            <span slot="flowType" slot-scope="text">
              <a-tag :color="text === '入库' ? 'green' : 'orange'">{{ text || '—' }}</a-tag>
            </span>
            <span slot="createdTime" slot-scope="text">
              {{ formatFlowTime(text) }}
            </span>
            <span slot="quantity" slot-scope="text, record">
              {{ formatFlowQuantity(text, record) }}
            </span>
          </s-table>
        </a-tab-pane>
      </a-tabs>
    </a-drawer>
  </div>
</template>

<script>
  import { STable, XCard } from '@/components'
  import { wcsInventoryPage, wcsInventoryExport } from '@/api/modular/wcs/WcsInventory'
  import { wcsMaterialStockFlowPage } from '@/api/modular/wcs/WcsMaterialStockFlow'

  export default {
    components: {
      XCard,
      STable
    },

    data() {
      return {
        queryParam: {},
        detailVisible: false,
        detailMaterialId: null,
        detailLabel: '',
        detailModalTab: 'inventory',
        summaryColumns: [
          {
            title: '物料编码',
            dataIndex: 'materialCode',
            scopedSlots: { customRender: 'materialCode' }
          },
          {
            title: '物料名称',
            dataIndex: 'materialName'
          },
          {
            title: '规格',
            dataIndex: 'specification'
          },
          {
            title: '单位',
            dataIndex: 'unit'
          },
          {
            title: '总库存数量',
            dataIndex: 'quantity'
          },
          {
            title: '状态',
            dataIndex: 'status'
          },
          {
            title: '更新时间',
            dataIndex: 'updatedTime'
          }
        ],
        detailColumns: [
          { title: '物料编码', dataIndex: 'materialCode', width: 110 },
          { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
          { title: '规格', dataIndex: 'specification' },
          { title: '单位', dataIndex: 'unit', width: 72 },
          { title: '库位编码', dataIndex: 'locationCode' },
          { title: '库位名称', dataIndex: 'locationName' },
          { title: '库区', dataIndex: 'area' },
          { title: '库存数量', dataIndex: 'quantity', width: 100 },
          { title: '状态', dataIndex: 'status', width: 88 },
          { title: '更新时间', dataIndex: 'updatedTime', width: 168 }
        ],
        stockFlowColumns: [
          { title: '时间', dataIndex: 'createdTime', width: 170, scopedSlots: { customRender: 'createdTime' } },
          { title: '任务号', dataIndex: 'taskId', width: 140, ellipsis: true },
          { title: '任务类型', dataIndex: 'taskType', width: 88 },
          { title: '方向', dataIndex: 'flowType', width: 80, scopedSlots: { customRender: 'flowType' } },
          { title: '物理动作', dataIndex: 'operType', width: 88 },
          { title: '状态', dataIndex: 'flowStatus', width: 80 },
          { title: '业务', dataIndex: 'bizCategory', width: 110 },
          { title: '动作', dataIndex: 'bizOperation', width: 80 },
          { title: '单号', dataIndex: 'orderNo', width: 180 },
          { title: 'SKU', dataIndex: 'sku', width: 120 },
          { title: '库位类型', dataIndex: 'locationTypeCode', width: 96 },
          { title: '物料编码', dataIndex: 'materialCode', width: 120 },
          { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
          { title: '库位编码', dataIndex: 'locationCode', width: 120 },
          { title: '库位名称', dataIndex: 'locationName', ellipsis: true },
          { title: '数量', dataIndex: 'quantity', width: 100, scopedSlots: { customRender: 'quantity' } },
          { title: '单位', dataIndex: 'unit', width: 70 },
          { title: '批次', dataIndex: 'batchNo', width: 120 },
          { title: '条码', dataIndex: 'barcode', width: 120 },
          { title: '设备', dataIndex: 'deviceId', width: 100, ellipsis: true },
          { title: '操作人', dataIndex: 'operatorName', width: 100 },
          { title: '备注', dataIndex: 'remark', ellipsis: true }
        ],
        selectedRowKeys: [],
        selectedRows: [],
        options: {
          alert: { show: true, clear: () => { this.selectedRowKeys = [] } },
          rowSelection: {
            selectedRowKeys: this.selectedRowKeys,
            onChange: this.onSelectChange
          }
        }
      }
    },

    computed: {
      detailModalTitle () {
        const code = this.detailLabel || '—'
        return `物料库存 — ${code}`
      },
      /** 右侧抽屉宽度：大屏固定上限，小屏占满大部分视口 */
      detailDrawerWidth () {
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
          return '100%'
        }
        if (typeof window !== 'undefined' && window.innerWidth < 1200) {
          return '92%'
        }
        return '1200px'
      }
    },

    methods: {
      loadSummaryData (parameter) {
        return wcsInventoryPage(Object.assign(parameter, this.queryParam)).then((res) => res.data)
      },

      resetQuery () {
        this.queryParam = {}
        this.$refs.table.refresh(true)
      },

      openDetail (record) {
        if (!record || !record.materialId) {
          this.$message.warning('无法打开：缺少物料信息')
          return
        }
        this.detailMaterialId = record.materialId
        this.detailLabel = record.materialCode || record.materialName || ''
        this.detailModalTab = 'inventory'
        this.detailVisible = true
        this.$nextTick(() => {
          if (this.$refs.detailTable) {
            this.$refs.detailTable.refresh(true)
          }
        })
      },

      closeDetail () {
        this.detailVisible = false
        this.detailMaterialId = null
        this.detailLabel = ''
        this.detailModalTab = 'inventory'
      },

      loadDetailData (parameter) {
        if (!this.detailMaterialId) {
          return Promise.resolve({ totalRows: 0, pageNo: 1, rows: [] })
        }
        return wcsInventoryPage(Object.assign({}, parameter, { materialId: this.detailMaterialId })).then((res) => res.data)
      },

      loadStockFlowData (parameter) {
        if (!this.detailMaterialId) {
          return Promise.resolve({ totalRows: 0, pageNo: 1, rows: [] })
        }
        return wcsMaterialStockFlowPage(
          Object.assign({}, parameter, { id: this.detailMaterialId })
        ).then((res) => {
          const page = res && res.data
          if (!page) {
            return { rows: [], totalRows: 0, pageNo: parameter.pageNo || 1, totalPage: 0 }
          }
          return page
        })
      },

      formatFlowTime (time) {
        if (!time) return '—'
        const d = new Date(time)
        if (Number.isNaN(d.getTime())) return ''
        return d.toLocaleString('zh-CN', { hour12: false })
      },

      formatFlowQuantity (qty, record) {
        if (qty === null || qty === undefined || qty === '') return '—'
        const str = String(qty).trim()
        if (str === '') return '—'
        const prefix = record && record.flowType === '出库' ? '-' : ''
        return prefix + str
      },

      async handleExport() {
          this.confirmLoading = true
          const response = await wcsInventoryExport(this.queryParam)

          this.downloadFile(response, `库存数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
      },

      downloadFile(response, fileName) {
        const blob = new Blob([response.data], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = fileName
        link.click()
        URL.revokeObjectURL(url)
        this.confirmLoading = false
        this.$message.success('导出成功')
      },

      onSelectChange(selectedRowKeys, selectedRows) {
        this.selectedRowKeys = selectedRowKeys
        this.selectedRows = selectedRows
      }
    }

  }
</script>

<style lang="less">
  .table-operator {
    margin-bottom: 18px;
  }

  button {
    margin-right: 8px;
  }

  .wcs-inventory-detail-drawer .ant-drawer-body {
    padding-bottom: 24px;
  }
</style>
