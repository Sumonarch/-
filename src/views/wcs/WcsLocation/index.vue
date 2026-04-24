<template>
  <div>
    <x-card >
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="[16, 12]">
            <a-col :xl="8" :lg="8" :md="12" :sm="24">
              <a-form-item label="库位编码">
                <a-input v-model="queryParam.locationCode" allow-clear placeholder="请输入库位编码" />
              </a-form-item>
            </a-col>
            <a-col :xl="8" :lg="8" :md="12" :sm="24">
              <a-form-item label="库位名称">
                <a-input v-model="queryParam.locationName" allow-clear placeholder="请输入库位名称" />
              </a-form-item>
            </a-col>
            <a-col :xl="8" :lg="8" :md="12" :sm="24">
              <a-form-item label="库区">
                <a-select v-model="queryParam.area" allow-clear placeholder="全部" style="width: 100%">
                  <a-select-option value="A">A（左仓）</a-select-option>
                  <a-select-option value="B">B（右仓）</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :xl="8" :lg="8" :md="12" :sm="24">
              <a-form-item label="库位类型">
                <a-input v-model="queryParam.locationType" allow-clear placeholder="如：立库（模糊）" />
              </a-form-item>
            </a-col>
            <a-col :xl="8" :lg="8" :md="12" :sm="24">
              <a-form-item label="级别">
                <a-input v-model="queryParam.level" allow-clear placeholder="与列表「级别」一致" />
              </a-form-item>
            </a-col>
            <a-col :xl="8" :lg="8" :md="12" :sm="24">
              <a-form-item label="堆垛层">
                <a-input-number
                  v-model="queryParam.stackerLevel"
                  :min="0"
                  :precision="0"
                  placeholder="层"
                  style="width: 100%"
                />
              </a-form-item>
            </a-col>
            <a-col :xl="8" :lg="8" :md="12" :sm="24">
              <a-form-item label="堆垛列">
                <a-input-number
                  v-model="queryParam.stackerColumn"
                  :min="0"
                  :precision="0"
                  placeholder="列"
                  style="width: 100%"
                />
              </a-form-item>
            </a-col>
            <a-col :xl="8" :lg="8" :md="12" :sm="24">
              <a-form-item label="状态">
                <a-select v-model="queryParam.locationStatus" allow-clear placeholder="全部" style="width: 100%">
                  <a-select-option value="空闲">空闲</a-select-option>
                  <a-select-option value="占用">占用</a-select-option>
                  <a-select-option value="锁定">锁定</a-select-option>
                  <a-select-option value="预留">预留</a-select-option>
                  <a-select-option value="故障">故障</a-select-option>
                  <a-select-option value="满">满</a-select-option>
                  <a-select-option value="半空">半空</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="16" style="margin-top: 4px">
            <a-col :span="24">
              <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              <a-button style="margin-left: 8px" @click="resetLocationQuery">重置</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false" class="wcs-location-list-card">
      <s-table ref="table" :columns="columns" :data="loadData" :alert="options.alert" :rowKey="(record) => record.id"
        :rowSelection="options.rowSelection"
        :scroll="{ x: 2000 }"
        :pagination="{
          pageSizeOptions: ['10', '20', '50', '100', '200', '500'], 
          showSizeChanger: true, 
          pageSize: 20, 
          showTotal: (total) => `共 ${total} 条` 
        }"
      >
        <template slot="locationCodeLink" slot-scope="text, record">
          <a @click="openLocationDetail(record)">{{ text }}</a>
        </template>
        <template slot="operator" >
          <a-button @click="handleAdd" icon="plus" type="primary">新增</a-button>
          <a-button @click="handleImport" icon="upload" type="primary" style="margin-left: 10px">导入</a-button>
          <a-button 
            type="primary" 
            icon="download" 
            @click="handleExport"
            title="导出当前查询条件下的所有数据（请先点击查询筛选数据）"
            style="margin-left: 10px"
          >
            导出全部
          </a-button>
          <a-button @click="handleExportSelected" icon="download" type="primary" style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0">
            选择导出
          </a-button>
          <a-button
            style="margin-left: 10px"
            :disabled="selectedRowKeys.length < 1"
            @click="openBatchStatusModal"
          >批量修改库位状态</a-button>
          <a-button style="margin-left: 10px" type="danger" :disabled="selectedRowKeys.length < 1"
             @click="batchDelete">
            <a-icon type="delete" />批量删除
          </a-button>
        </template>
        <span slot="action" slot-scope="text, record">
          <a @click="$refs.editForm.edit(record)">编辑</a>
          <a-divider type="vertical" />
          <a-popconfirm placement="topRight" title="确认删除？"
            @confirm="() => singleDelete(record)">
            <a>删除</a>
          </a-popconfirm>
        </span>
        <span slot="status" slot-scope="text">
          <a-tag :color="locationStatusColor(text)">{{ text || '—' }}</a-tag>
        </span>
        <span slot="enableTag" slot-scope="text">
          <a-tag :color="text == 1 ? 'green' : 'red'">{{ text == 1 ? '可用' : '禁用' }}</a-tag>
        </span>
        <span slot="lockType" slot-scope="text">
          <a-tag :color="lockTypeColor(text)">{{ lockTypeText(text) }}</a-tag>
        </span>
        <span slot="hasInventory" slot-scope="text">
          <a-tag :color="inventoryFlagColor(text)">{{ inventoryFlagText(text) }}</a-tag>
        </span>
        <span slot="isLocked" slot-scope="text">
          <a-tag :color="lockedFlagColor(text)">{{ lockedFlagText(text) }}</a-tag>
        </span>
        <span slot="stackerLc" slot-scope="text, record">
          {{ stackerLevelColText(record) }}
        </span>
        <span slot="areaTag" slot-scope="text">
          <template v-if="text === 'A'">A（左仓）</template>
          <template v-else-if="text === 'B'">B（右仓）</template>
          <template v-else>{{ text || '—' }}</template>
        </span>
      </s-table>
      <import-form ref="importForm" @ok="handleOk" />
      <edit-form ref="editForm" @ok="handleOk" />
      <location-inventory-modal ref="locationInventoryModal" />

      <a-modal
        title="批量修改库位状态"
        :visible="batchStatusVisible"
        :confirmLoading="batchStatusSubmitting"
        okText="确定"
        cancelText="取消"
        @ok="submitBatchStatus"
        @cancel="closeBatchStatusModal"
      >
        <p style="margin-bottom: 12px; color: rgba(0,0,0,.65)">已选 <b>{{ selectedRowKeys.length }}</b> 个库位，将统一设为目标状态（与列表筛选中的状态一致）。</p>
        <a-form-item label="新状态" :labelCol="{ span: 5 }" :wrapperCol="{ span: 18 }" style="margin-bottom: 0">
          <a-select v-model="batchStatusTarget" placeholder="请选择" style="width: 100%">
            <a-select-option v-for="opt in locationStatusOptions" :key="opt" :value="opt">{{ opt }}</a-select-option>
          </a-select>
        </a-form-item>
      </a-modal>

      <a-drawer
        :title="locationDetailTitle"
        placement="right"
        :width="locationDetailDrawerWidth"
        :visible="locationDetailVisible"
        :destroyOnClose="true"
        wrapClassName="wcs-location-detail-drawer"
        :bodyStyle="{ paddingTop: '8px' }"
        @close="closeLocationDetail"
      >
        <a-descriptions bordered :column="2" size="small" style="margin-bottom: 12px;">
          <a-descriptions-item label="库位编码">{{ currentLocationRecord.locationCode || '—' }}</a-descriptions-item>
          <a-descriptions-item label="库位名称">{{ currentLocationRecord.locationName || '—' }}</a-descriptions-item>
          <a-descriptions-item label="库位类型">{{ currentLocationRecord.locationType || '—' }}</a-descriptions-item>
          <a-descriptions-item label="库区">{{ formatAreaText(currentLocationRecord.area) }}</a-descriptions-item>
          <a-descriptions-item label="级别">{{ currentLocationRecord.level || '—' }}</a-descriptions-item>
          <a-descriptions-item label="堆垛机(层/列)">{{ stackerLevelColText(currentLocationRecord) }}</a-descriptions-item>
          <a-descriptions-item label="状态">{{ currentLocationRecord.status || '—' }}</a-descriptions-item>
          <a-descriptions-item label="状态操作人">{{ currentLocationRecord.statusOperateUserName || '—' }}</a-descriptions-item>
          <a-descriptions-item label="可用标志">{{ currentLocationRecord.enable === 1 ? '可用' : '禁用' }}</a-descriptions-item>
          <a-descriptions-item label="锁定类型">{{ lockTypeText(currentLocationRecord.lockType) }}</a-descriptions-item>
          <a-descriptions-item label="是否有货">{{ inventoryFlagText(currentLocationRecord.hasInventory) }}</a-descriptions-item>
          <a-descriptions-item label="锁定">{{ lockedFlagText(currentLocationRecord.isLocked) }}</a-descriptions-item>
          <a-descriptions-item label="最大承重(kg)">{{ currentLocationRecord.maxWeightKg !== null && currentLocationRecord.maxWeightKg !== undefined && currentLocationRecord.maxWeightKg !== '' ? currentLocationRecord.maxWeightKg : '—' }}</a-descriptions-item>
          <a-descriptions-item label="描述" :span="2">{{ currentLocationRecord.description || '—' }}</a-descriptions-item>
          <a-descriptions-item label="备注" :span="2">{{ currentLocationRecord.remark || '—' }}</a-descriptions-item>
        </a-descriptions>

        <a-tabs defaultActiveKey="inventory">
          <a-tab-pane key="inventory" tab="库存明细">
            <s-table
              v-if="locationDetailVisible && detailLocationId"
              ref="detailInventoryTable"
              :columns="detailInventoryColumns"
              :data="loadLocationInventoryData"
              :rowKey="(record) => record.id"
              :pagination="{
                pageSizeOptions: ['10', '20', '50', '100', '200'],
                showSizeChanger: true,
                pageSize: 20,
                showTotal: (total) => `共 ${total} 条`
              }"
            />
          </a-tab-pane>
        </a-tabs>
      </a-drawer>
    </a-card>
  </div>
</template>

<script>
  import { STable, XCard, XDown } from '@/components'
  import { wcsLocationPage, wcsLocationDelete, wcsLocationExport, wcsLocationExportSelected, wcsLocationBatchUpdateStatus } from '@/api/modular/wcs/WcsLocation'
  import { wcsInventoryPage } from '@/api/modular/wcs/WcsInventory'
  import importForm from './importForm'
  import editForm from './editForm'
  import locationInventoryModal from './locationInventoryModal'

  export default {
    components: {
      XDown,
      XCard,
      STable,
      importForm,
      editForm,
      locationInventoryModal
    },

    data() {
      return {
        hasSearched: false,
        queryParam: {},
        locationStatusOptions: ['空闲', '占用', '锁定', '预留', '故障', '满', '半空'],
        batchStatusVisible: false,
        batchStatusSubmitting: false,
        batchStatusTarget: '空闲',
        columns: [
          {
            title: '库位编码',
            dataIndex: 'locationCode',
            width: 132,
            sorter: true,
            defaultSortOrder: 'ascend',
            scopedSlots: { customRender: 'locationCodeLink' }
          },
          {
            title: '库位名称',
            dataIndex: 'locationName',
            width: 168,
            sorter: true
          },
          {
            title: '库位类型',
            dataIndex: 'locationType',
            width: 96,
            sorter: true
          },
          {
            title: '库区',
            dataIndex: 'area',
            width: 112,
            sorter: true,
            scopedSlots: { customRender: 'areaTag' }
          },
          {
            title: '级别',
            dataIndex: 'level',
            width: 72,
            sorter: true
          },
          {
            title: '堆垛机(层/列)',
            dataIndex: 'stackerLevel',
            width: 118,
            sorter: true,
            scopedSlots: { customRender: 'stackerLc' }
          },
          {
            title: '状态',
            dataIndex: 'status',
            width: 100,
            sorter: true,
            scopedSlots: { customRender: 'status' }
          },
          {
            title: '状态操作人',
            dataIndex: 'statusOperateUserName',
            width: 120
          },
          {
            title: '可用标志',
            dataIndex: 'enable',
            width: 96,
            sorter: true,
            scopedSlots: { customRender: 'enableTag' }
          },
          {
            title: '锁定类型',
            dataIndex: 'lockType',
            width: 120,
            sorter: true,
            scopedSlots: { customRender: 'lockType' }
          },
          {
            title: '是否有货',
            dataIndex: 'hasInventory',
            width: 100,
            scopedSlots: { customRender: 'hasInventory' }
          },
          {
            title: '锁定',
            dataIndex: 'isLocked',
            width: 88,
            sorter: true,
            scopedSlots: { customRender: 'isLocked' }
          },
          {
            title: '最大承重(kg)',
            dataIndex: 'maxWeightKg',
            width: 118,
            sorter: true,
            customRender: (text) => (text != null && text !== '' ? text : '—')
          },
          {
            title: '描述',
            dataIndex: 'description',
            width: 160,
            ellipsis: true,
            sorter: true
          },
          {
            title: '备注',
            dataIndex: 'remark',
            width: 160,
            ellipsis: true,
            sorter: true
          },
        ],
        selectedRowKeys: [],
        selectedRows: [],
        locationDetailVisible: false,
        detailLocationId: null,
        currentLocationRecord: {},
        detailInventoryColumns: [
          { title: '物料编码', dataIndex: 'materialCode', width: 120 },
          { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
          { title: '规格', dataIndex: 'specification' },
          { title: '单位', dataIndex: 'unit', width: 72 },
          { title: '批次号', dataIndex: 'batchNo', width: 120 },
          { title: '库存数量', dataIndex: 'quantity', width: 100 },
          { title: '状态', dataIndex: 'status', width: 88 },
          { title: '更新时间', dataIndex: 'updatedTime', width: 168 }
        ],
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
      locationDetailTitle () {
        const code = this.currentLocationRecord.locationCode || this.currentLocationRecord.locationName || '—'
        return `库位详情 — ${code}`
      },
      locationDetailDrawerWidth () {
        if (typeof window !== 'undefined' && window.innerWidth < 768) return '100%'
        if (typeof window !== 'undefined' && window.innerWidth < 1200) return '92%'
        return '1200px'
      }
    },

    created() {
      if (true) {
        this.columns.push({
          title: '操作',
          width: 220,
          fixed: 'right',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        })
      }
    },

    methods: {
      /** 列表查询 / 导出与后端 WcsLocationPageInputModel 对齐 */
      buildLocationListQuery () {
        const p = this.queryParam || {}
        const q = { ...p }
        if (q.locationCode) q.code = q.locationCode
        if (q.locationName) q.name = q.locationName
        if (q.stackerLevel === undefined || q.stackerLevel === null || q.stackerLevel === '') {
          delete q.stackerLevel
        }
        if (q.stackerColumn === undefined || q.stackerColumn === null || q.stackerColumn === '') {
          delete q.stackerColumn
        }
        return q
      },
      resetLocationQuery () {
        this.queryParam = {}
      },
      normalizeDisplayToken (val) {
        // 去掉控制字符/零宽字符，避免表格里出现“蓝色小竖条”这类不可见文本
        return String(val == null ? '' : val)
          .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
          .trim()
      },
      locationStatusColor (status) {
        const s = this.normalizeDisplayToken(status)
        if (!s) return 'default'
        if (['空闲', '可用', '正常', 'FREE', 'AVAILABLE', '0'].includes(s)) return 'green'
        if (['占用', '有货', 'IN_USE', 'OCCUPIED', '1'].includes(s)) return 'gold'
        if (['预留', 'RESERVED', 'PENDING'].includes(s)) return 'blue'
        if (['锁定', 'LOCKED'].includes(s)) return 'orange'
        if (['禁用', '不可用', '异常', '故障', 'DISABLED', 'UNAVAILABLE', 'ERROR'].includes(s)) return 'red'
        return 'default'
      },
      lockTypeColor (lockType) {
        const t = this.lockTypeText(lockType).toUpperCase()
        if (!t) return 'default'
        if (['人工锁定', '盘点锁定', '维护锁定', '双伸后位锁', '系统锁', '人工锁', '业务锁', 'SYSTEM', 'MANUAL', 'BUSINESS'].includes(t)) return 'orange'
        if (['设备故障', '禁用', '异常锁', 'DISABLED', 'ERROR'].includes(t)) return 'red'
        if (['无锁', '无', 'NONE', 'UNLOCK', 'UNLOCKED', '0', '—'].includes(t)) return 'green'
        return 'blue'
      },
      lockTypeText (lockType) {
        const raw = this.normalizeDisplayToken(lockType)
        if (!raw) return '—'
        const t = raw.toUpperCase()
        if (t === '1') return '人工锁定'
        if (t === '2') return '设备故障'
        if (t === '3') return '盘点锁定'
        if (t === '4') return '维护锁定'
        if (t === '5') return '双伸后位锁'
        if (['0', 'NONE', 'UNLOCK', 'UNLOCKED'].includes(t)) return '无锁'
        return raw
      },
      inventoryFlagText (val) {
        const s = this.normalizeDisplayToken(val).toLowerCase()
        return ['1', 'true', 'yes', 'y', '有', '有货'].includes(s) ? '有货' : '无货'
      },
      inventoryFlagColor (val) {
        const s = this.normalizeDisplayToken(val).toLowerCase()
        return ['1', 'true', 'yes', 'y', '有', '有货'].includes(s) ? 'green' : 'default'
      },
      lockedFlagText (val) {
        const s = this.normalizeDisplayToken(val).toLowerCase()
        return ['1', 'true', 'yes', 'y', '锁定', 'locked'].includes(s) ? '锁定' : '未锁定'
      },
      lockedFlagColor (val) {
        const s = this.normalizeDisplayToken(val).toLowerCase()
        return ['1', 'true', 'yes', 'y', '锁定', 'locked'].includes(s) ? 'red' : 'green'
      },
      stackerLevelColText (record) {
        const lv = record.stackerLevel
        const col = record.stackerColumn
        if (lv == null && col == null) return '—'
        return `${lv != null ? lv : '—'} / ${col != null ? col : '—'}`
      },
      formatAreaText (area) {
        if (area === 'A') return 'A（左仓）'
        if (area === 'B') return 'B（右仓）'
        return area || '—'
      },
      openLocationDetail (record) {
        if (!record || !record.id) {
          this.$message.warning('无法打开：缺少库位信息')
          return
        }
        this.detailLocationId = record.id
        this.currentLocationRecord = { ...record }
        this.locationDetailVisible = true
      },
      closeLocationDetail () {
        this.locationDetailVisible = false
        this.detailLocationId = null
        this.currentLocationRecord = {}
      },
      loadData (parameter) {
        const q = this.buildLocationListQuery()
        const merged = Object.assign({}, parameter, q)
        // 首次加载时 s-table 往往在 a-table 初始化排序状态之前就请求，需显式默认排序与后端一致
        if (!merged.sortField || merged.sortOrder == null || merged.sortOrder === '') {
          merged.sortField = 'locationCode'
          merged.sortOrder = 'ascend'
        }
        return wcsLocationPage(merged).then((res) => res.data)
      },
      loadLocationInventoryData (parameter) {
        if (!this.detailLocationId) {
          return Promise.resolve({ totalRows: 0, pageNo: 1, rows: [] })
        }
        return wcsInventoryPage(Object.assign({}, parameter, { locationId: this.detailLocationId })).then((res) => res.data)
      },
      handleAdd() {
        this.$refs.editForm.add()
      },

      handleImport() {
        this.$refs.importForm.show()
      },

      async handleExport() {
          this.confirmLoading = true
          const q = this.buildLocationListQuery()
          const response = await wcsLocationExport(q)
          
          this.downloadFile(response, `库位数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
      },

      async handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请先选择要导出的数据')
          return
        }
        this.confirmLoading = true
        const paramIds = this.selectedRowKeys.map(d => ({ id: d }))
        const response = await wcsLocationExportSelected(paramIds)
        this.downloadFile(response, `库位数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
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

      singleDelete(record) {
        const param = [{ 'id': record.id }]
        this.wcsLocationDelete(param)
      },

      openBatchStatusModal () {
        if (this.selectedRowKeys.length < 1) {
          this.$message.warning('请先选择库位')
          return
        }
        this.batchStatusTarget = '空闲'
        this.batchStatusVisible = true
      },
      closeBatchStatusModal () {
        this.batchStatusVisible = false
        this.batchStatusSubmitting = false
      },
      submitBatchStatus () {
        if (!this.batchStatusTarget) {
          this.$message.warning('请选择新状态')
          return
        }
        if (this.selectedRowKeys.length < 1) {
          this.$message.warning('请先选择库位')
          return
        }
        this.batchStatusSubmitting = true
        wcsLocationBatchUpdateStatus({
          ids: this.selectedRowKeys,
          status: this.batchStatusTarget
        }).then((res) => {
          if (res.success) {
            this.$message.success(res.message || '批量更新成功')
            this.closeBatchStatusModal()
            this.$refs.table.clearRefreshSelected()
          } else {
            this.$message.error(res.message || '更新失败')
          }
        }).catch((err) => {
          this.$message.error('更新错误：' + (err && err.message ? err.message : '未知错误'))
        }).finally(() => {
          this.batchStatusSubmitting = false
        })
      },
      batchDelete() {
        const paramIds = this.selectedRowKeys.map((d) => {
          return { 'id': d }
        })
        this.wcsLocationDelete(paramIds)
      },

      wcsLocationDelete(param) {
        wcsLocationDelete(param).then((res) => {
          if (res.success) {
            this.$message.success('删除成功')
            this.$refs.table.clearRefreshSelected()
          } else {
            this.$message.error('删除失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('删除错误：' + err.message)
        })
      },

      handleOk() {
        this.$refs.table.refresh()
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

  .wcs-location-list-card {
    .ant-table-wrapper .ant-table-body,
    .ant-table-wrapper .ant-table-content {
      overflow-x: auto;
    }
    .ant-table-thead > tr > th,
    .ant-table-tbody > tr > td {
      white-space: nowrap;
    }
  }

  .wcs-location-detail-drawer .ant-drawer-body {
    padding-bottom: 24px;
  }
</style>
