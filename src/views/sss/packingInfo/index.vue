<template>
  <div>
    <x-card v-if="hasPerm('ssspackinginfo:page')">
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="波次号">
                <a-input v-model="queryParam.code" allow-clear placeholder="请输入波次号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="装箱时间">
                <a-range-picker v-model="dateRange" @change="onDateChange" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="店铺名称">
                <a-input v-model="queryParam.name" allow-clear placeholder="请输入店铺名称" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="货柜编码">
                <a-input v-model="queryParam.cabinetCode" allow-clear placeholder="请输入货柜编码" />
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
        <a-button style="margin-left: 10px" type="danger" :disabled="!hasSelected" v-if="hasPerm(':delete')"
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
            <a-popconfirm v-if="hasPerm('ssspackinginfo:delete')" placement="topRight" title="确认删除？"
              @confirm="() => singleDelete(record)">
              <a>删除</a>
            </a-popconfirm>
          </span>

          <!-- 嵌套子表格 - 订单详情 -->
          <template slot="expandedRowRender" slot-scope="record">
            <a-table :columns="innerColumns" :data-source="record.details" :pagination="false" size="small">
              
            </a-table>
          </template>
        </a-table>
      </div>
    </a-card>
  </div>
</template>

<script>
  import { XCard } from '@/components'
  import { sssPackingInfoPage, sssPackingInfoDelete } from '@/api/modular/sss/packingInfoManage'

  export default {
    components: {
      XCard,
    },

    data() {
      return {
        pagination: {
          current: 1,
          pageSize: 10,
          total: 0,
          showSizeChanger: true,
          pageSizeOptions: ['10', '50', '100', '200', '500'],
          showTotal: total => `共 ${total} 条`
        },
        dateRange: [], // 时间范围
        queryParam: {},
        tableData: [],
        loading: false,
        selectedRowKeys: [],

        // 主表列定义
        columns: [
          {
            title: '波次号',
            dataIndex: 'batchCode'
          },
          {
            title: '分拣单号',
            dataIndex: 'sortingNo'
          },
          {
            title: '货柜编码',
            dataIndex: 'cabinetCode',
          },
          {
            title: '店铺名称',
            dataIndex: 'shopName',
          },
          {
            title: '装箱时间',
            dataIndex: 'packingTime'
          },
          {
            title: '装箱位置',
            dataIndex: 'location'
          },
          {
            title: '操作',
            width: '100px',
            dataIndex: 'action',
            scopedSlots: { customRender: 'action' }
          }
        ],
        // 子表格列定义 - 订单详情
        innerColumns: [
          {
            title: '商品名称',
            dataIndex: 'productName'
          },
          {
            title: '商品条码',
            dataIndex: 'productBarcode'
          },
          {
            title: '数量',
            dataIndex: 'quantity'
          },
          {
            title: '扫码时间',
            dataIndex: 'confirmTime'
          },
        ]
      }
    },

    computed: {
      hasSelected() {
        return this.selectedRowKeys.length > 0;
      }
    },

    created() {
      this.loadTableData()
    },

    methods: {

      // 统一加载数据
      async loadTableData(pager = { current: 1, pageSize: 10 }) {
        this.loading = true
        try {
          const parameter = {
            pageNo: pager.current,
            pageSize: pager.pageSize,
            ...this.queryParam
          }
          const res = await sssPackingInfoPage(parameter)
          this.tableData = res.data.rows

          // ★★★ 更新分页
          this.pagination = {
            ...this.pagination,
            current: res.data.pageNo,
            pageSize: res.data.pageSize,
            total: res.data.totalRows
          }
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
       * 单个删除
       */
      singleDelete(record) {
        const param = [{ 'id': record.id }]
        this.sssPackingInfoDelete(param)
      },

      /**
       * 批量删除
       */
      batchDelete() {
        const paramIds = this.selectedRowKeys.map((d) => ({ 'id': d }))
        this.sssPackingInfoDelete(paramIds)
      },

      /**
       * 删除
       */
      sssPackingInfoDelete(param) {
        this.loading = true
        sssPackingInfoDelete(param).then((res) => {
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
        this.loadTableData({ current: 1, pageSize: this.pagination.pageSize })
      },

      onSelectChange(selectedRowKeys) {
        this.selectedRowKeys = selectedRowKeys
      },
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