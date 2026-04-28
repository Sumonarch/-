<template>
  <div>
    <a-alert
      type="info"
      style="margin-bottom: 12px"
      show-icon
      message="播种墙出库（多单合并路径）"
      description="流程建议：建单 →「审核」锁定需求与库存 →「生成波次」编组（波次仅负责分拣/分货到格口，不改变审核结果）→ 立库/总拣物料到边线 →「开始播种」按格口分流 → 分拣完成后打包发货。标准直拣单列请用「出库单」菜单。"
    />
    <x-card >
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="出库单号">
                <a-input v-model="queryParam.orderCode" allow-clear placeholder="请输入出库单号" />
              </a-form-item>
            </a-col>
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
          </a-row>
          <a-row :gutter="48" style="margin-top: 16px;">
            <a-col :md="8" :sm="24">
              <a-form-item label="库位编码">
                <a-input v-model="queryParam.locationCode" allow-clear placeholder="请输入库位编码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="波次号">
                <a-input v-model="queryParam.waveCode" allow-clear placeholder="播种出库波次" />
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
    <a-card :bordered="false">
      <s-table ref="table" :columns="columns" :data="loadData" :alert="options.alert" :rowKey="(record) => record.id"
        :rowSelection="options.rowSelection"
        :pagination="{
          pageSizeOptions: ['10', '20', '50', '100', '200', '500'], 
          showSizeChanger: true, 
          pageSize: 20, 
          showTotal: (total) => `共 ${total} 条` 
        }"
      >
        <span slot="orderCodeLink" slot-scope="text, record">
          <a @click="showDetail(record)">{{ text }}</a>
        </span>
        <span slot="waveCode" slot-scope="text">
          <a v-if="text" @click.stop="openWavePickingDetail(text)">{{ text }}</a>
          <span v-else>—</span>
        </span>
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
            type="primary"
            icon="cluster"
            style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0"
            @click="handleCreateWaveAndPrintPicking"
          >
            生成波次并打印拣货单
          </a-button>
          <a-button
            type="primary"
            ghost
            icon="apartment"
            style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0"
            title="按每波出库单上限拆成多个波次，每波一个新波次号"
            @click="openBatchCreateWavesModal"
          >
            批量拆分生成波次
          </a-button>
          <a-button type="default" icon="printer" style="margin-left: 10px" @click="openPickingPrintModal">
            按波次打印拣货单
          </a-button>
          <a-button
            type="default"
            icon="plus-square"
            style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0"
            @click="openAddToWaveModal(null)"
          >
            加入已有波次
          </a-button>
          <a-button
            type="default"
            icon="minus-square"
            style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0"
            @click="batchRemoveFromWave"
          >
            批量移出波次
          </a-button>
          <a-button style="margin-left: 10px" type="danger" :disabled="selectedRowKeys.length < 1"
             @click="batchDelete">
            <a-icon type="delete" />批量删除
          </a-button>
        </template>
        <span slot="action" slot-scope="text, record">
          <a-dropdown>
            <a class="ant-dropdown-link">
              更多 <a-icon type="down" />
            </a>
            <a-menu slot="overlay">
              <a-menu-item v-if="record.status === '待处理' || record.status === '0'">
                <a @click="$refs.editForm.edit(record)">编辑</a>
              </a-menu-item>
              <a-menu-item v-if="showSowing(record)">
                <a @click="openSowing(record)">播种作业</a>
              </a-menu-item>
              <a-menu-item v-if="showAudit(record)">
                <a-popconfirm placement="topRight" title="确认审核？将按明细从播种区库位扣减库存（可先审核，再生成波次用于分拣编组）。" @confirm="() => audit(record)">
                  <a>审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="showUnAudit(record)">
                <a-popconfirm placement="topRight" title="确认反审核？将恢复立体库库存并清空已播数量。" @confirm="() => unAudit(record)">
                  <a>反审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="showCompleteOutbound(record)">
                <a-popconfirm placement="topRight" title="确认本单已完成实物出库？" @confirm="() => completeOutbound(record)">
                  <a>确认出库</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="showAddToWave(record)">
                <a @click="openAddToWaveModal(record)">加入已有波次</a>
              </a-menu-item>
              <a-menu-item v-if="showRemoveFromWave(record)">
                <a-popconfirm placement="topRight" title="确认将该出库单移出当前波次？" @confirm="() => removeFromWave([record.id])">
                  <a>移出波次</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="showDelete(record)">
                <a-popconfirm placement="topRight" title="确认删除？" @confirm="() => singleDelete(record)">
                  <a>删除</a>
                </a-popconfirm>
              </a-menu-item>
            </a-menu>
          </a-dropdown>
        </span>
        <span slot="status" slot-scope="text">
          <a-tag :color="statusTagColor(text)">{{ statusLabel(text) }}</a-tag>
        </span>
      </s-table>
      <import-form ref="importForm" @ok="handleOk" />
      <edit-form ref="editForm" @ok="handleOk" />
      <sowing-form ref="sowingForm" @ok="handleOk" />
      <a-modal
        title="按波次打印汇总拣货单"
        :visible="pickingModalVisible"
        okText="打印"
        cancelText="取消"
        @ok="submitPickingPrint"
        @cancel="pickingModalVisible = false"
      >
        <a-input v-model="pickingWaveInput" placeholder="请输入波次号，如 BZW20260410120000123" />
      </a-modal>
      <a-modal
        title="批量拆分生成波次"
        :visible="batchCreateWavesModalVisible"
        okText="确定生成"
        cancelText="取消"
        :confirmLoading="batchCreateWavesSubmitting"
        @ok="submitBatchCreateWaves"
        @cancel="closeBatchCreateWavesModal"
      >
        <p style="margin-bottom: 8px; color: rgba(0,0,0,.65);">
          将把 {{ batchCreateWavesPendingCount }} 张「已审核」且尚未分波次的出库单，按先后顺序每
          <strong>{{ batchMaxOrdersPerWave }}</strong> 张拆成一个波次；共约
          {{ batchCreateWavesEstimatedWaves }} 个波次。其余勾选（非已审核或已有波次）已忽略。
        </p>
        <a-form layout="vertical">
          <a-form-item label="每波波次出库单上限（含本数上限 1～200，默认 40）">
            <a-input-number
              v-model="batchMaxOrdersPerWave"
              :min="1"
              :max="200"
              style="width: 100%"
            />
          </a-form-item>
        </a-form>
        <p style="font-size: 12px; color: rgba(0,0,0,.45);">
          成功后仅自动打开第一份汇总拣货单打印；其余波次请到「按波次打印拣货单」或「出库波次」页处理。
        </p>
      </a-modal>
      <a-modal
        title="加入已有波次"
        :visible="addToWaveModalVisible"
        okText="确定"
        cancelText="取消"
        :confirmLoading="addToWaveSubmitting"
        @ok="submitAddToWave"
        @cancel="closeAddToWaveModal"
      >
        <p style="margin-bottom: 8px; color: rgba(0,0,0,.65);">
          将把 {{ addToWaveTargetIds.length }} 张「已审核」且未分波次的出库单并入下方波次（波次须已在系统中存在）。
        </p>
        <a-input v-model="addToWaveCodeInput" placeholder="请输入已有波次号，如 BZW20260410120000123" />
      </a-modal>
      <div id="wcsSowOutPrintContainer" style="display: none;"></div>
      <!-- 明细抽屉 -->
      <a-drawer
        title="播种墙出库明细"
        placement="right"
        width="50%"
        :visible="detailVisible"
        @close="detailVisible = false"
      >
        <div v-if="currentRecord">
          <a-descriptions title="出库单信息" bordered>
            <a-descriptions-item label="出库单号">{{ currentRecord.orderCode }}</a-descriptions-item>
            <a-descriptions-item label="出库类型">{{ currentRecord.outboundType || '无' }}</a-descriptions-item>
            <a-descriptions-item label="客户">{{ currentRecord.customer || '无' }}</a-descriptions-item>
            <a-descriptions-item label="出库日期">{{ currentRecord.outboundDate || '无' }}</a-descriptions-item>
            <a-descriptions-item label="状态">{{ statusLabel(currentRecord.status) }}</a-descriptions-item>
            <a-descriptions-item label="创建人">{{ currentRecord.createdUserName || '无' }}</a-descriptions-item>
            <a-descriptions-item label="出入库操作人">{{ currentRecord.operateUserName || '无' }}</a-descriptions-item>
            <a-descriptions-item label="总数量">{{ currentRecord.totalQuantity || 0 }}</a-descriptions-item>
            <a-descriptions-item label="备注" :span="2">{{ currentRecord.remark || '无' }}</a-descriptions-item>
          </a-descriptions>
          
          <a-divider>明细列表</a-divider>
          <a-table :columns="detailColumns" :data-source="currentRecord.details" rowKey="id" :pagination="false">
            <span slot="quantity" slot-scope="text">{{ text }}</span>
            <span slot="sowedQuantity" slot-scope="text">{{ text != null ? text : 0 }}</span>
          </a-table>
        </div>
      </a-drawer>
      <a-drawer
        title="波次详情（汇总拣货）"
        placement="right"
        width="60%"
        :visible="wavePickingDetailVisible"
        :destroyOnClose="true"
        @close="closeWavePickingDetail"
      >
        <a-spin :spinning="wavePickingDetailLoading">
          <template v-if="wavePickingDetail">
            <a-descriptions bordered size="small" :column="1">
              <a-descriptions-item label="波次号">{{ wavePickingDetail.wave }}</a-descriptions-item>
              <a-descriptions-item label="制单时间（最早）">{{ wavePickingDetail.createdText }}</a-descriptions-item>
              <a-descriptions-item label="包含出库单">{{ wavePickingDetail.ordersText }}</a-descriptions-item>
            </a-descriptions>
            <a-divider>按物料·容器·库位汇总</a-divider>
            <a-table
              :columns="wavePickingColumns"
              :data-source="wavePickingDetail.lines"
              row-key="__key"
              :pagination="false"
              size="small"
            />
            <p style="margin-top:12px;color:rgba(0,0,0,.45);font-size:12px">
              说明：数量为同一波次内按「物料 + 立体库拣货库位 + 容器/托盘」合并后的汇总，用于按容器总拣。
            </p>
          </template>
        </a-spin>
      </a-drawer>
    </a-card>
  </div>
</template>

<script>
  import { STable, XCard, XDown } from '@/components'
  import { wcsSowingWallOutboundPage, wcsSowingWallOutboundDelete, wcsSowingWallOutboundExport, wcsSowingWallOutboundExportSelected, wcsSowingWallOutboundEdit, wcsSowingWallOutboundAudit, wcsSowingWallOutboundUnAudit, wcsSowingWallOutboundCreateWave, wcsSowingWallOutboundBatchCreateWaves, wcsSowingWallOutboundPickingListByWave, wcsSowingWallOutboundCompleteOutbound, wcsSowingWallOutboundAddToWave, wcsSowingWallOutboundRemoveFromWave, wcsSowingWallOutboundRecordPickingListPrinted } from '@/api/modular/wcs/WcsSowingWallOutbound'
  import moment from 'moment'
  import importForm from './importForm'
  import editForm from './editForm'
  import sowingForm from './sowingForm'

  export default {
    name: 'SowingWallOutboundList',
    components: {
      XDown,
      XCard,
      STable,
      importForm,
      editForm,
      sowingForm
    },

    data() {
      return {
        hasSearched: false,
        queryParam: {},
        pickingModalVisible: false,
        pickingWaveInput: '',
        batchCreateWavesModalVisible: false,
        batchMaxOrdersPerWave: 40,
        batchCreateWavesEligibleIds: [],
        batchCreateWavesPendingCount: 0,
        batchCreateWavesSubmitting: false,
        addToWaveModalVisible: false,
        addToWaveCodeInput: '',
        addToWaveTargetIds: [],
        addToWaveSubmitting: false,
        columns: [
          {
            title: '出库单号',
            dataIndex: 'orderCode',
            scopedSlots: { customRender: 'orderCodeLink' }
          },
          {
            title: '波次号',
            dataIndex: 'waveCode',
            width: 160,
            ellipsis: true,
            scopedSlots: { customRender: 'waveCode' }
          },
          {
            title: '新增时间',
            dataIndex: 'createdTime'
          },
          {
            title: '创建人',
            dataIndex: 'createdUserName'
          },
          {
            title: '出入库操作人',
            dataIndex: 'operateUserName'
          },
          {
            title: '单据状态',
            dataIndex: 'status',
            scopedSlots: { customRender: 'status' }
          },
          {
            title: '总数量',
            dataIndex: 'totalQuantity'
          },
          {
            title: '备注',
            dataIndex: 'remark'
          },
          {
            title: '操作',
            dataIndex: 'action',
            scopedSlots: { customRender: 'action' },
            width: 180
          }
        ],
        loadData(parameter) {
          this.hasSearched = true
          parameter = Object.assign(parameter, this.queryParam)
          return wcsSowingWallOutboundPage(parameter).then(res => {
            if (res.success && res.data) {
              if (res.data.rows) {
                res.data.rows = res.data.rows.map(record => {
                  // 保留原始的details数组
                  const originalDetails = record.details
                  // 从details数组中提取库位信息
                  let locationCode = record.locationCode
                  let locationName = record.locationName
                  let area = record.area
                  
                  if (originalDetails && originalDetails.length > 0) {
                    const detail = originalDetails[0]
                    locationCode = detail.locationCode || record.locationCode
                    locationName = detail.locationName || record.locationName
                    area = detail.area || record.area
                  }
                  
                  // 构建返回结果
                  const result = {
                    ...record,
                    orderCode: record.orderNo,
                    waveCode: record.waveCode,
                    totalQuantity: record.totalQuantity,
                    locationCode: locationCode,
                    locationName: locationName,
                    area: area,
                    details: originalDetails // 保留原始details数组
                  }
                  return result
                })
              }
              return res.data
            }
          })
        },
        selectedRowKeys: [],
        selectedRows: [],
        options: {
          alert: {
            show: true,
            clear: () => {
              this.selectedRowKeys = []
              this.selectedRows = []
            }
          },
          rowSelection: {
            selectedRowKeys: this.selectedRowKeys,
            onChange: (selectedRowKeys, selectedRows) => {
              this.selectedRowKeys = selectedRowKeys
              this.selectedRows = selectedRows || []
            }
          }
        },
        // 明细抽屉相关
        detailVisible: false,
        currentRecord: null,
        wavePickingDetailVisible: false,
        wavePickingDetailLoading: false,
        wavePickingDetail: null,
        wavePickingColumns: [
          { title: '物料编码', dataIndex: 'materialCode', width: 110 },
          { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
          { title: '规格', dataIndex: 'specification', width: 100 },
          { title: '容器/托盘', dataIndex: 'pickPalletCode', width: 120, ellipsis: true },
          { title: '库位编码', dataIndex: 'locationCode', width: 110 },
          { title: '库位名称', dataIndex: 'locationName', ellipsis: true },
          { title: '拣货数量', dataIndex: 'quantity', width: 90 },
          { title: '单位', dataIndex: 'unit', width: 60 }
        ],
        detailColumns: [
          {
            title: '物料编码',
            dataIndex: 'materialCode'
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
            title: '播种墙槽位',
            dataIndex: 'sowingWallSlot'
          },
          {
            title: '库位编码',
            dataIndex: 'locationCode'
          },
          {
            title: '数量',
            dataIndex: 'quantity'
          },
          {
            title: '已播',
            dataIndex: 'sowedQuantity',
            scopedSlots: { customRender: 'sowedQuantity' }
          },
          {
            title: '单位',
            dataIndex: 'unit'
          },
          {
            title: '批次号',
            dataIndex: 'batchNo'
          },
          {
            title: '备注',
            dataIndex: 'remark'
          }
        ]
      }
    },
    computed: {
      batchCreateWavesEstimatedWaves () {
        const n = this.batchCreateWavesPendingCount || 0
        const cap = Math.min(200, Math.max(1, Number(this.batchMaxOrdersPerWave) || 40))
        if (n <= 0) return 0
        return Math.ceil(n / cap)
      }
    },
    methods: {
      statusLabel (text) {
        if (text === '1' || text === '已审核') return '已审核'
        if (text === '0' || text === '待处理') return '待处理'
        if (text === '播种中') return '播种中'
        if (text === '播种完成') return '播种完成'
        if (text === '已出库') return '已出库'
        return text || '—'
      },
      statusTagColor (text) {
        if (text === '1' || text === '已审核') return 'green'
        if (text === '播种中') return 'blue'
        if (text === '播种完成') return 'cyan'
        if (text === '已出库') return 'purple'
        if (text === '0' || text === '待处理') return 'orange'
        return 'default'
      },
      showAudit (record) {
        const s = record.status
        return s === '待处理' || s === '0'
      },
      showUnAudit (record) {
        const s = record.status
        if (s === '已出库') return false
        return s === '已审核' || s === '1' || s === '播种中' || s === '播种完成'
      },
      showCompleteOutbound (record) {
        return record.status === '播种完成'
      },
      showDelete (record) {
        const s = record.status
        return s === '待处理' || s === '0'
      },
      showSowing (record) {
        const s = record.status
        if (s === '待处理' || s === '0') return false
        if (s === '已出库') return false
        return s === '已审核' || s === '1' || s === '播种中' || s === '播种完成'
      },
      isPendingOutbound (record) {
        const s = record.status
        return s === '待处理' || s === '0'
      },
      hasWaveCode (record) {
        const w = record.waveCode
        return !!(w && String(w).trim())
      },
      isAuditedOutbound (record) {
        const s = record && record.status
        return s === '已审核' || s === '1'
      },
      showAddToWave (record) {
        return this.isAuditedOutbound(record) && !this.hasWaveCode(record)
      },
      showRemoveFromWave (record) {
        const s = record.status
        if (!this.hasWaveCode(record)) return false
        if (s === '播种中' || s === '播种完成' || s === '已出库') return false
        return true
      },
      openAddToWaveModal (record) {
        let ids = []
        if (record && record.id) {
          ids = [record.id]
        } else {
          ids = [...(this.selectedRowKeys || [])]
        }
        if (!ids.length) {
          this.$message.warning('请勾选出库单或从行菜单操作')
          return
        }
        const rows = record && record.id ? [record] : (this.selectedRows || [])
        if (rows.length !== ids.length) {
          this.$message.warning('选择状态已失效，请重新勾选出库单后再试')
          return
        }
        const bad = rows.filter((r) => {
          if (!this.isAuditedOutbound(r)) return true
          if (this.hasWaveCode(r)) return true
          return false
        })
        if (bad.length) {
          this.$message.warning('仅「已审核」且尚未分波次的单据可加入已有波次')
          return
        }
        this.addToWaveTargetIds = ids
        this.addToWaveCodeInput = ''
        this.addToWaveModalVisible = true
      },
      closeAddToWaveModal () {
        this.addToWaveModalVisible = false
        this.addToWaveCodeInput = ''
        this.addToWaveTargetIds = []
        this.addToWaveSubmitting = false
      },
      async submitAddToWave () {
        const code = (this.addToWaveCodeInput || '').trim()
        if (!code) {
          this.$message.warning('请输入波次号')
          return
        }
        if (!this.addToWaveTargetIds.length) {
          this.closeAddToWaveModal()
          return
        }
        this.addToWaveSubmitting = true
        try {
          const res = await wcsSowingWallOutboundAddToWave({
            outboundOrderIds: this.addToWaveTargetIds,
            waveCode: code
          })
          if (res.success) {
            this.$message.success('已加入波次')
            this.closeAddToWaveModal()
            this.selectedRowKeys = []
            this.selectedRows = []
            this.$refs.table.refresh(true)
          } else {
            this.$message.error(res.message || '加入波次失败')
          }
        } catch (e) {
          this.$message.error(e.message || '加入波次失败')
        } finally {
          this.addToWaveSubmitting = false
        }
      },
      removeFromWave (ids) {
        if (!ids || !ids.length) return
        const payload = ids.map((id) => ({ id }))
        wcsSowingWallOutboundRemoveFromWave(payload).then((res) => {
          if (res.success) {
            this.$message.success('已移出波次')
            this.selectedRowKeys = []
            this.selectedRows = []
            this.$refs.table.refresh(true)
          } else {
            this.$message.error(res.message || '操作失败')
          }
        }).catch((err) => {
          this.$message.error(err.message || '操作失败')
        })
      },
      batchRemoveFromWave () {
        const rows = this.selectedRows || []
        if (!rows.length) {
          this.$message.warning('请勾选出库单')
          return
        }
        const bad = rows.filter((r) => !this.showRemoveFromWave(r))
        if (bad.length) {
          this.$message.warning('仅已分波且尚未开始播种的单据可移出波次')
          return
        }
        this.$confirm({
          title: '移出波次',
          content: `确定将选中的 ${rows.length} 张出库单移出当前波次？`,
          onOk: () => this.removeFromWave(this.selectedRowKeys)
        })
      },
      completeOutbound (record) {
        wcsSowingWallOutboundCompleteOutbound({ id: record.id }).then((res) => {
          if (res.success) {
            this.$message.success('已确认出库')
            this.$refs.table.refresh()
          } else {
            this.$message.error(res.message || '操作失败')
          }
        }).catch((err) => {
          this.$message.error(err.message || '操作失败')
        })
      },
      openSowing (record) {
        this.$refs.sowingForm.show(record)
      },
      handleAdd() {
        this.$refs.editForm.add()
      },
      // 显示明细
      showDetail(record) {
        this.currentRecord = record
        this.detailVisible = true
      },
      closeWavePickingDetail () {
        this.wavePickingDetailVisible = false
        this.wavePickingDetail = null
      },
      async openWavePickingDetail (waveCode) {
        const code = (waveCode || '').trim()
        if (!code) return
        this.wavePickingDetailVisible = true
        this.wavePickingDetailLoading = true
        this.wavePickingDetail = null
        try {
          const res = await wcsSowingWallOutboundPickingListByWave(code)
          if (!res.success || !res.data) {
            this.$message.error(res.message || '获取波次详情失败')
            this.closeWavePickingDetail()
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
            pickPalletCode: (() => {
              const pc = line.pickPalletCode != null ? line.pickPalletCode : line.PickPalletCode
              if (pc !== null && pc !== undefined && String(pc).trim() !== '') return String(pc).trim()
              return '—'
            })(),
            locationCode: line.locationCode != null ? line.locationCode : line.LocationCode,
            locationName: line.locationName != null ? line.locationName : line.LocationName,
            quantity: line.quantity != null ? line.quantity : line.Quantity,
            unit: line.unit != null ? line.unit : line.Unit
          }))
          this.wavePickingDetail = {
            wave,
            createdText: created ? moment(created).format('YYYY-MM-DD HH:mm:ss') : '—',
            ordersText: orderNos.length ? orderNos.join('、') : '—',
            lines
          }
        } catch (e) {
          this.$message.error(e.message || '获取波次详情失败')
          this.closeWavePickingDetail()
        } finally {
          this.wavePickingDetailLoading = false
        }
      },
      handleImport() {
        this.$refs.importForm.show()
      },
      handleExport() {
        if (!this.hasSearched) {
          this.$message.warning('请先点击查询按钮筛选数据')
          return
        }
        wcsSowingWallOutboundExport(this.queryParam).then(res => {
          const blob = new Blob([res], { type: 'application/vnd.ms-excel' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `播种墙出库_${new Date().getTime()}.xlsx`
          link.click()
          window.URL.revokeObjectURL(url)
        })
      },
      handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请选择要导出的数据')
          return
        }
        wcsSowingWallOutboundExportSelected({ ids: this.selectedRowKeys }).then(res => {
          const blob = new Blob([res], { type: 'application/vnd.ms-excel' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `播种墙出库_${new Date().getTime()}.xlsx`
          link.click()
          window.URL.revokeObjectURL(url)
        })
      },
      batchDelete() {
        this.$confirm({
          title: '确认删除',
          content: '确定要删除选中的记录吗？',
          okText: '确定',
          cancelText: '取消',
          onOk: () => {
            const paramIds = this.selectedRowKeys.map((d) => ({ id: d }))
            wcsSowingWallOutboundDelete(paramIds).then((res) => {
              if (res.success) {
                this.$message.success('删除成功')
                this.$refs.table.refresh()
              } else {
                this.$message.error('删除失败：' + res.message)
              }
            }).catch((err) => {
              this.$message.error('删除错误：' + err.message)
            })
          }
        })
      },
      singleDelete(record) {
        wcsSowingWallOutboundDelete([{ id: record.id }]).then((res) => {
          if (res.success) {
            this.$message.success('删除成功')
            this.$refs.table.refresh()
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
      // 审核
      audit(record) {
        const auditData = {
          id: record.id
        }
        wcsSowingWallOutboundAudit(auditData).then((res) => {
          if (res.success) {
            this.$message.success('审核成功')
            this.$refs.table.refresh()
          } else {
            this.$message.error('审核失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('审核错误：' + err.message)
        })
      },

      // 反审核
      unAudit (record) {
        const auditData = {
          id: record.id
        }
        wcsSowingWallOutboundUnAudit(auditData).then((res) => {
          if (res.success) {
            this.$message.success('反审核成功')
            this.$refs.table.refresh()
          } else {
            this.$message.error('反审核失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('反审核错误：' + err.message)
        })
      },

      openBatchCreateWavesModal () {
        if (!this.selectedRowKeys.length) {
          this.$message.warning('请勾选至少一张出库单')
          return
        }
        const rows = this.selectedRows || []
        const rowById = new Map(rows.map((r) => [r.id, r]))
        const eligibleIds = []
        for (const id of this.selectedRowKeys) {
          const r = rowById.get(id)
          if (!r) continue
          if (this.isAuditedOutbound(r) && !this.hasWaveCode(r)) {
            eligibleIds.push(id)
          }
        }
        if (!eligibleIds.length) {
          this.$message.warning('仅「已审核」且尚未分波次的单据可参与批量拆分波次')
          return
        }
        const ignored = this.selectedRowKeys.length - eligibleIds.length
        if (ignored > 0) {
          this.$message.info(`已忽略 ${ignored} 张非已审核或已分波次的勾选，将处理 ${eligibleIds.length} 张`)
        }
        this.batchCreateWavesEligibleIds = eligibleIds
        this.batchCreateWavesPendingCount = eligibleIds.length
        this.batchCreateWavesModalVisible = true
      },
      closeBatchCreateWavesModal () {
        this.batchCreateWavesModalVisible = false
        this.batchCreateWavesEligibleIds = []
        this.batchCreateWavesPendingCount = 0
        this.batchCreateWavesSubmitting = false
      },
      async submitBatchCreateWaves () {
        if (!this.batchCreateWavesEligibleIds.length) {
          this.closeBatchCreateWavesModal()
          return
        }
        const cap = Math.min(200, Math.max(1, Number(this.batchMaxOrdersPerWave) || 40))
        this.batchCreateWavesSubmitting = true
        try {
          const res = await wcsSowingWallOutboundBatchCreateWaves({
            outboundOrderIds: this.batchCreateWavesEligibleIds,
            maxOrdersPerWave: cap
          })
          if (!res.success || !res.data) {
            this.$message.error(res.message || '批量生成波次失败')
            return
          }
          const raw = res.data.waves || res.data.Waves || []
          const waves = raw.map((w) => ({
            waveCode: w.waveCode != null ? w.waveCode : w.WaveCode,
            outboundCount: w.outboundCount != null ? w.outboundCount : w.OutboundCount
          })).filter((w) => w.waveCode)
          const codesText = waves.map((w) => w.waveCode).join('、')
          if (waves.length <= 1) {
            this.$message.success(`波次：${codesText}`)
          } else {
            this.$notification.success({
              message: `已生成 ${waves.length} 个波次`,
              description: codesText,
              duration: 10
            })
          }
          if (waves[0]) {
            await this.printPickingHtml(waves[0].waveCode)
          }
          this.closeBatchCreateWavesModal()
          this.selectedRowKeys = []
          this.selectedRows = []
          this.$refs.table.refresh(true)
        } catch (e) {
          this.$message.error(e.message || '批量生成波次失败')
        } finally {
          this.batchCreateWavesSubmitting = false
        }
      },

      async handleCreateWaveAndPrintPicking () {
        if (!this.selectedRowKeys.length) {
          this.$message.warning('请勾选至少一张出库单')
          return
        }
        const rows = this.selectedRows || []
        const bad = rows.filter((r) => {
          const s = r.status
          const audited = s === '已审核' || s === '1'
          const hasWave = r.waveCode && String(r.waveCode).trim()
          return !audited || hasWave
        })
        if (rows.length && bad.length) {
          this.$message.warning('仅「已审核」且尚未分波次的单据可生成波次（须先审核再走分拣编组）')
          return
        }
        if (!rows.length && this.selectedRowKeys.length) {
          this.$message.warning('选择状态已失效，请重新勾选出库单后再试')
          return
        }
        try {
          const res = await wcsSowingWallOutboundCreateWave({
            outboundOrderIds: this.selectedRowKeys
          })
          if (!res.success || !res.data) {
            this.$message.error(res.message || '生成波次失败')
            return
          }
          const waveCode = res.data.waveCode || res.data.WaveCode
          this.$message.success(`波次已生成：${waveCode}`)
          await this.printPickingHtml(waveCode)
          this.selectedRowKeys = []
          this.selectedRows = []
          this.$refs.table.refresh(true)
        } catch (e) {
          this.$message.error(e.message || '生成波次失败')
        }
      },

      openPickingPrintModal () {
        const codes = [...new Set((this.selectedRows || []).map((r) => r.waveCode).filter(Boolean))]
        this.pickingWaveInput = codes.length === 1 ? codes[0] : ''
        this.pickingModalVisible = true
      },

      async submitPickingPrint () {
        const code = (this.pickingWaveInput || '').trim()
        if (!code) {
          this.$message.warning('请输入波次号')
          return
        }
        try {
          await this.printPickingHtml(code)
          this.pickingModalVisible = false
        } catch (e) {
          this.$message.error(e.message || '获取拣货单失败')
        }
      },

      async printPickingHtml (waveCode) {
        const res = await wcsSowingWallOutboundPickingListByWave(waveCode)
        if (!res.success || !res.data) {
          throw new Error(res.message || '获取拣货单失败')
        }
        const d = res.data
        const lines = d.lines || d.Lines || []
        const orderNos = d.outboundOrderNos || d.OutboundOrderNos || []
        const created = d.createdTime || d.CreatedTime
        let el = document.getElementById('wcsSowOutPrintContainer')
        if (!el) {
          el = document.createElement('div')
          el.id = 'wcsSowOutPrintContainer'
          el.style.display = 'none'
          document.body.appendChild(el)
        }
        const rowsHtml = lines.map((line) => {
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
        }).join('')
        const wave = d.waveCode || d.WaveCode || waveCode
        el.innerHTML = `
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
            <p style="margin-top:16px;color:#666;font-size:12px">说明：数量为同一波次内按「物料 + 立体库拣货库位 + 容器/托盘」合并后的汇总，用于按容器总拣。</p>
          </div>`
        const w = window.open('', '_blank')
        if (w) {
          w.document.write(`<!DOCTYPE html><html><head><title>拣货单 ${wave}</title></head><body>${el.innerHTML}</body></html>`)
          w.document.close()
          w.focus()
          w.print()
        } else {
          this.$message.warning('请允许弹出窗口以打印，或检查浏览器拦截设置')
        }
        try {
          await wcsSowingWallOutboundRecordPickingListPrinted({ waveCode: wave })
        } catch (e) {
          /* 登记打印时间失败不影响已打印单据 */
        }
      }
    }
  }
</script>
