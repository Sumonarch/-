<template>
  <div>
    <x-card v-if="hasPerm('sssorder:page')">
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="店铺名称">
                <a-input v-model="queryParam.name" allow-clear placeholder="请输入点位名称" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="订单状态">
                <a-select v-model="queryParam.status" allow-clear placeholder="请选择订单状态">
                  <a-select-option v-for="item in orderStatus" :key="item.code" :value="item.code">
                    {{ item.value }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="分拣单号">
                <a-input v-model="queryParam.sortingNo" allow-clear placeholder="请输入分拣单号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="货柜编码">
                <a-input v-model="queryParam.code" allow-clear placeholder="请输入货柜编码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="推单时间">
                <a-range-picker v-model="dateRange" @change="onDateChange" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="handleOk()">查询</a-button>
              <a-button style="margin-left: 8px" @click="resetQuery()">重置</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false">
      <div style="margin-bottom: 16px">
        <a-button type="primary" @click="handleImport" icon="upload">导入</a-button>
        <!-- <a-button 
          type="primary" 
          icon="download" 
          @click="handleExport"
          title="导出当前查询条件下的所有数据（请先点击查询筛选数据）"
          style="margin-left: 10px"
        >
          导出查询结果
        </a-button>
        <a-button 
          @click="handleExportSelected" 
          icon="download" 
          type="primary" 
          style="margin-left: 10px"
          :disabled="!hasSelected"
        >
          选择导出
        </a-button> -->
        <a-button style="margin-left: 10px" type="danger" :disabled="!hasSelected" v-if="hasPerm('sssorder:delete')"
          @click="batchDelete">
          <a-icon type="delete" />批量删除
        </a-button>
        <span style="margin-left: 8px" v-if="hasSelected">
          {{ `已选择 ${selectedRowKeys.length} 条记录` }}
        </span>
      </div>

      <div class="table-container">
        <a-table ref="table" :columns="columns" :data-source="tableData" :rowKey="record => record.id" :row-selection="{ 
          selectedRowKeys: selectedRowKeys, 
          onChange: onSelectChange 
        }" :loading="loading" :expandIconAsCell="true" :expandIconColumnIndex="0" :pagination="pagination"
          @change="handleTableChange">
          <!-- 主表操作列 -->
          <span slot="action" slot-scope="text, record">
            <a-popconfirm v-if="hasPerm('sssorder:delete')" placement="topRight" title="确认删除？"
              @confirm="() => singleDelete(record)">
              <a>删除</a>
            </a-popconfirm>
          </span>
          <span slot="mustReplenish" slot-scope="text">
            <a-badge :status="text ? 'success' : 'default'" :text="text ? '是' : '否'" />
          </span>
          <span slot="orderStatus" slot-scope="text">
            <a-tag :color="orderStatusColor(text)">{{ orderStatusFilter(text) }}</a-tag>
          </span>
          <span slot="errorMsg" slot-scope="text,record">
            <div 
              :style="{ 
                color: hasChildError(record) ? 'red' : (text ? 'red' : 'black'),
                cursor: hasChildError(record) ? 'pointer' : 'default'  // 有子项错误时显示指针，提示可展开
              }"
            >
              <!-- 优先级：子项有错误 → 显示“展开查看”；否则 → 显示父项自身错误或“无” -->
              {{ hasChildError(record) ? '展开查看' : (text || '无') }}
            </div>
          </span>

          <!-- 嵌套子表格 - 订单详情 -->
          <template slot="expandedRowRender" slot-scope="record">
            <a-table :columns="innerColumns" :data-source="record.orderDetails" :pagination="false" size="small">
              <span slot="isLowPrice" slot-scope="text">
                <a-badge :status="text ? 'success' : 'default'" :text="text ? '是' : '否'" />
              </span>
              <span slot="errorMsg" slot-scope="text">
                <div :style="{ color: text ? 'red' : 'black' }">{{ text || '无' }}</div>
              </span>
              <span slot="action" slot-scope="text">
                <a  @click="handleSowingDetail(record.sowingDetails)">播种明细</a>
              </span>
            </a-table>
          </template>
        </a-table>
      </div>


      <import-form ref="importForm" @ok="handleOk" />
    </a-card>

    <!-- 播种明细抽屉 -->
      <a-drawer
        title="播种明细"
        :width="800"
        placement="right"
        :closable="false"
        :visible="sowingDetailVisible"
        @close="onSowingDetailClose"
      >
        <a-table 
          bordered 
          :columns="sowingDetailColumns" 
          :data-source="sowingDetails"
          :pagination="false"
        >
          <span slot="confirmTime" slot-scope="text">
            {{ text ? moment(text).format('YYYY-MM-DD HH:mm:ss') : '无' }}
          </span>
        </a-table>
      </a-drawer>
  </div>
</template>

<script>
  import { XCard } from '@/components'
  import { sssOrderPage, sssOrderDelete } from '@/api/modular/sss/orderManage'
  import { sysDictTypeDropDown } from '@/api/modular/system/dictManage'
  import importForm from './importForm'
  import moment from 'moment'; // 导入 moment

  export default {
    components: {
      XCard,
      importForm
    },

    data() {
      return {
        // 播种明细相关
        sowingDetailVisible: false,
        sowingDetails: [],
        pagination: {
          current: 1,
          pageSize: 10,
          total: 0,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50'],
          showTotal: total => `共 ${total} 条`
        },
        orderStatus: [], // 订单状态
        dateRange: [], // 时间范围
        queryParam: {},
        tableData: [],
        loading: false,
        selectedRowKeys: [],

        // 主表列定义
        columns: [
          {
            title: '错误信息',
            dataIndex: 'errorMsg',
            width: 200,
            scopedSlots: { customRender: 'errorMsg' }
          },
          {
            title: '分拣单号',
            dataIndex: 'sortingNo',
            width: 120, // 短编码类，固定窄宽
          },
          {
            title: '货柜编码',
            dataIndex: 'cabinetCode',
            width: 110,
          },
          {
            title: '三方设备号',
            dataIndex: 'thirdPartyDeviceNo',
            width: 140, // 设备号略长，适度加宽
          },
          {
            title: '店铺名称',
            dataIndex: 'shopName',
            width: 150, // 名称类预留一定长度
          },
          {
            title: '店铺地址',
            dataIndex: 'shopAddress',
            width: 260, // 长文本列，分配最大宽度
          },
          {
            title: '点位等级',
            dataIndex: 'pointLevel',
            width: 90, // 短文本/等级类，窄宽足够
          },
          {
            title: '可补货周期',
            dataIndex: 'replenishCycle',
            width: 110,
          },
          {
            title: '可补货时间范围',
            dataIndex: 'replenishTimeRange',
            width: 140, // 时间范围（如“09:00-18:00”）需足够宽度
          },
          {
            title: '推单时间',
            dataIndex: 'pushTime',
            width: 140, // 日期时间格式（如“2024-05-20 14:30”）固定宽度
          },
          {
            title: '必盘补货',
            dataIndex: 'mustReplenish',
            scopedSlots: { customRender: 'mustReplenish' },
            width: 90, // 布尔值显示（是/否），窄宽
          },
          {
            title: '播种状态',
            dataIndex: 'orderStatus',
            scopedSlots: { customRender: 'orderStatus' },
            width: 110, // 标签类显示，预留标签间距
          },
          {
            title: '波次号',
            dataIndex: 'batch.batchCode',
            width: 120,
          },
          {
            title: '完成时间',
            dataIndex: 'completeTime',
            width: 140, // 同推单时间，保持格式统一
          },
          {
            title: '操作',
            key: 'action',
            width: 150, // 固定操作列宽度，避免按钮挤压
            scopedSlots: { customRender: 'action' }
          }
        ],

        // 子表格列定义 - 订单详情
        innerColumns: [
          {
            title: '错误信息',
            dataIndex: 'errorMsg',
            width: 130,
            scopedSlots: { customRender: 'errorMsg' }
          },
          {
            title: '货道号',
            dataIndex: 'channelNo',
            width: 80, // 短编号（如“1-01”），窄宽
          },
          {
            title: '商品名称',
            dataIndex: 'productName',
            width: 150,
          },
          {
            title: '商品编码',
            dataIndex: 'productCode',
            width: 130, // 编码类长度适中
          },
          {
            title: '商品条码',
            dataIndex: 'productBarcode',
            width: 150, // 条码通常比编码长，适度加宽
          },
          {
            title: '库存',
            dataIndex: 'stock',
            width: 80, // 纯数字，窄宽足够
          }, 
          {
            title: '低价品',
            dataIndex: 'isLowPrice',
            scopedSlots: { customRender: 'isLowPrice' },
            width: 80, // 布尔值显示，窄宽
          },
          {
            title: '待补货',
            dataIndex: 'replenishedQuantity',
            width: 80, // 数字类，统一窄宽
          },
          {
            title: '已完成播种数量',
            dataIndex: 'completeQuantity',
            width: 120, // 列名较长，需分配足够宽度避免换行
          },
          {
            title: '操作',
            width: 100, 
            dataIndex: 'action',
            scopedSlots: { customRender: 'action' }
          },
        ],

        // 播种明细列定义
        sowingDetailColumns: [
          {
            title: '序号',
            customRender: (text, record, index) => index + 1
          },
          { title: '订单明细ID', dataIndex: 'sssOrderDetailId' },
          { title: '播种投入数量', dataIndex: 'inputQuantity' },
          {
            title: '确认时间',
            dataIndex: 'confirmTime',
            scopedSlots: { customRender: 'confirmTime' }
          },
          { title: '扫描的条码', dataIndex: 'scanProductBarcode' }
        ]
      }
    },

    computed: {
      hasSelected() {
        return this.selectedRowKeys.length > 0;
      }
    },

    created() {
      this.sysDictTypeDropDown()
      this.loadTableData()
    },

    methods: {
      /**
       * 判断当前父项的子项是否存在错误信息
       * @param {Object} parentRecord 父项记录
       * @returns {boolean} 是否有子项存在错误
       */
      hasChildError(parentRecord) {
        // 防止子项数据不存在导致的报错
        if (!parentRecord?.orderDetails || parentRecord.orderDetails.length === 0) {
          return false;
        }
        // 检查是否有任意子项的errorMsg不为空
        return parentRecord.orderDetails.some(child => 
          child.errorMsg && child.errorMsg.trim() !== ''
        );
      },

      // 统一加载数据
      async loadTableData(pager = { current: 1, pageSize: 10 }) {
        this.loading = true
        try {
          const parameter = {
            pageNo: pager.current,
            pageSize: pager.pageSize,
            ...this.queryParam
          }
          const res = await sssOrderPage(parameter)
          this.tableData = res.data.rows

          // ★★★ 更新分页
          this.pagination = {
            ...this.pagination,
            current: res.data.pageNo,
            pageSize: res.data.pageSize,
            total: res.data.totalRows
          }
        } catch (err) {
          this.$message.error('加载数据失败：' + err.message)
        } finally {
          this.loading = false
        }
      },

      // 分页/条数变化回调
      handleTableChange(pagination) {
        this.loadTableData(pagination)
      },

      /**
       * 日期范围变更
       */
      onDateChange(date, dateString) {
        this.queryParam.CreatedTime = dateString[0] ? dateString[0] + ' 00:00:00' : null
        this.queryParam.CompletedTime = dateString[1] ? dateString[1] + ' 23:59:59' : null
      },

      /**
       * 获取字典数据
       */
      sysDictTypeDropDown() {
        sysDictTypeDropDown({ code: 'sss_order_status' }).then((res) => {
          this.orderStatus = res.data
        })
      },
      /**
       * 订单状态转换
       */
      orderStatusFilter(value) {
        const values = this.orderStatus.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].value
        }
      },
      orderStatusColor(value) {
        const values = this.orderStatus.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].color
        }
      },

      /**
       * 导入
       */
      handleImport() {
        this.$refs.importForm.show()
      },

      /**
       * 导出全部
       */
      async handleExport() {
        this.loading = true
        try {
          const response = await sssOrderExport(this.queryParam)
          this.downloadFile(response, `订单数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
        } catch (error) {
          this.$message.error('导出失败：' + error.message)
        } finally {
          this.loading = false
        }
      },

      /**
       * 导出选中
       */
      async handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请先选择要导出的数据')
          return
        }
        this.loading = true
        try {
          const paramIds = this.selectedRowKeys.map(d => ({ id: d }))
          const response = await sssOrderExportSelected(paramIds)
          this.downloadFile(response, `选中订单数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
        } catch (error) {
          this.$message.error('导出失败：' + error.message)
        } finally {
          this.loading = false
        }
      },

      /**
       * 下载文件通用方法
       */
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
        this.$message.success('导出成功')
      },

      /**
       * 单个删除
       */
      singleDelete(record) {
        const param = [{ 'id': record.id }]
        this.sssOrderDelete(param)
      },

      /**
       * 批量删除
       */
      batchDelete() {
        const paramIds = this.selectedRowKeys.map((d) => ({ 'id': d }))
        this.sssOrderDelete(paramIds)
      },

      /**
       * 删除
       */
      sssOrderDelete(param) {
        this.loading = true
        sssOrderDelete(param).then((res) => {
          if (res.success) {
            this.$message.success('删除成功')
            this.selectedRowKeys = []
            this.loadTableData()
          } else {
            this.$message.error('删除失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('删除错误：' + err.message)
        }).finally(() => {
          this.loading = false
        })
      },

      // 查询 & 重置
      handleOk() {
        this.loadTableData({ current: 1, pageSize: this.pagination.pageSize })
      },
      resetQuery() {
        this.queryParam = {}
        this.dateRange = []
        this.selectedRowKeys = []
        //this.initDateRange()
        this.loadTableData({ current: 1, pageSize: this.pagination.pageSize })
      },

      onSelectChange(selectedRowKeys) {
        this.selectedRowKeys = selectedRowKeys
      },
      // 打开播种明细抽屉
      handleSowingDetail(sowingDetails) {
        this.sowingDetails = sowingDetails || []
        this.sowingDetailVisible = true
      },
      // 关闭播种明细抽屉
      onSowingDetailClose() {
        this.sowingDetailVisible = false
        this.sowingDetails = []
      }
    }
  }
</script>

<style lang="less">
 .table-page-search-wrapper {
    margin-bottom: 16px;
  }
  
  .table-operation {
    margin-right: 8px;
  }

  /* 表格滚动容器：超出宽度时显示横向滚动条 */
  .table-container {
    overflow-x: auto; /* 关键：横向滚动 */
    margin-bottom: 16px; /* 避免与底部内容粘连 */
  }

  /* 主表样式：固定列宽+强制换行 */
  .ant-table {
    width: 100%;
    min-width: 1200px; /* 最小宽度（根据列数调整，确保列不挤压） */
    table-layout: fixed; /* 按设定宽度渲染 */

    td, th {
      white-space: normal !important; /* 允许换行 */
      word-break: break-all; /* 强制换行 */
      vertical-align: top;
      padding: 12px 8px;
    }
  }

  /* 子表样式：避免嵌套溢出 */
  .ant-table-small {
    width: 100%;
    table-layout: fixed;
    min-width: 800px; /* 子表最小宽度 */

    td, th {
      white-space: normal !important;
      word-break: break-all;
      padding: 8px 6px;
    }
  }
</style>