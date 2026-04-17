<template>
  <a-modal
    title="波次详情"
    :width="1600"
    :visible="visible"
    :confirmLoading="confirmLoading"
    @cancel="handleCancel"
    :footer="null"
  >
    <a-spin :spinning="confirmLoading">
      <a-table
        ref="table"
        :columns="columns"
        :data-source="tableData"
        :rowKey="record => record.id"
        :loading="loading"
        :row-selection="{ 
          selectedRowKeys: selectedRowKeys, 
          selectedRows: selectedRows,
          onChange: onSelectChange 
        }"
        :pagination="pagination"
        @change="handleTableChange"
        size="middle"
        :expandIconAsCell="true"
        :expandIconColumnIndex="0"
      >
        <!-- 主表列定义 -->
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
        
        <!-- 嵌套子表格 - 订单明细 -->
        <template slot="expandedRowRender" slot-scope="record">
          <a-table
            :columns="innerColumns"
            :data-source="record.orderDetails || []"
            :pagination="false"
            size="small"
            bordered
          >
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
    </a-spin>
  </a-modal>
</template>

<script>
import { sssBatchDetail } from '@/api/modular/sss/batchManage'
import { sssOrderDelete } from '@/api/modular/sss/orderManage'
import { sysDictTypeDropDown } from '@/api/modular/system/dictManage'

export default {
  data() {
    return {
      visible: false,
      confirmLoading: false,
      loading: false,
      tableData: [],
      orderStatus: [], // 订单状态
      batchId: null, 
      selectedRowKeys: [],
      selectedRows: [],

      // 分页配置
      pagination: {
        current: 1,
        pageSize: 20,
        total: 0,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50', '100', '200', '500'],
        showTotal: total => `共 ${total} 条`
      },

      // 主表列定义
      columns: [
        {
          title: '错误信息',
          dataIndex: 'errorMsg',
          scopedSlots: { customRender: 'errorMsg' }
        },
        {
          title: '波次号',
          dataIndex: 'batch.batchCode',
        },
        {
          title: '播种状态',
          dataIndex: 'orderStatus',
          scopedSlots: { customRender: 'orderStatus' },
        },
        {
          title: '分拣单号',
          dataIndex: 'sortingNo',
        },
        {
          title: '货柜编码',
          dataIndex: 'cabinetCode',
        },
        {
          title: '三方设备号',
          dataIndex: 'thirdPartyDeviceNo',
        },
        {
          title: '店铺名称',
          dataIndex: 'shopName',
        },
        {
          title: '店铺地址',
          dataIndex: 'shopAddress',
        },
        {
          title: '推单时间',
          dataIndex: 'pushTime',
        },
          {
          title: '完成时间',
          dataIndex: 'completeTime',
        },
        {
          title: '点位等级',
          dataIndex: 'pointLevel',
        },
        {
          title: '可补货周期',
          dataIndex: 'replenishCycle',
        },
        {
          title: '可补货时间范围',
          dataIndex: 'replenishTimeRange',
        },
        
        {
          title: '必盘补货',
          dataIndex: 'mustReplenish',
          scopedSlots: { customRender: 'mustReplenish' },
        },
      ],
      
      // 子表格列定义 - 订单明细
      innerColumns: [
        {
          title: '错误信息',
          dataIndex: 'errorMsg',
          scopedSlots: { customRender: 'errorMsg' }
        },
        {
          title: '货道号',
          dataIndex: 'channelNo',
        },
        {
          title: '商品名称',
          dataIndex: 'productName',
        },
        {
          title: '商品编码',
          dataIndex: 'productCode',
        },
        {
          title: '商品条码',
          dataIndex: 'productBarcode',
        },
        {
          title: '待补货',
          dataIndex: 'replenishedQuantity',
        },
        {
          title: '已完成播种数量',
          dataIndex: 'completeQuantity',
        },
        {
          title: '库存',
          dataIndex: 'stock',
        },
        {
          title: '低价品',
          dataIndex: 'isLowPrice',
          scopedSlots: { customRender: 'isLowPrice' }
        },
      ],
    }
  },
  created() {
      if (hasPerm('sssorder:delete')) {
        this.columns.push({
          title: '操作',
          width: '150px',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        })
      }
    },
  methods: {
    /**
     * 显示弹窗
     */
    show(batchId) {
      this.visible = true
      this.batchId = batchId// 保存传递过来的详情数据
      this.sysDictTypeDropDown()
      this.loadData() // 移除参数，使用实例的this.details
    },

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

    /**
     * 获取字典数据
     */
    sysDictTypeDropDown () {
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
    orderStatusColor(value){
      const values = this.orderStatus.filter(item => item.code == value)
      if (values.length > 0) {
        return values[0].color
      }
    },

    loadData (pager = { current: 1, pageSize: 20 }) {
      this.loading = true
      // 组装参数：符合后端BatchDetailInputModel格式
      const parameter = {
        pageNo: pager.current,
        pageSize: pager.pageSize,
        SssBatchId: this.batchId, 
      }
      sssBatchDetail(parameter).then((res) => {
        this.loading = false
        if (res.success) {
          this.tableData = res.data.rows
          // 更新分页
          this.pagination = {
            ...this.pagination,
            current: res.data.pageNo,
            pageSize: res.data.pageSize,
            total: res.data.totalRows
          }
        } else {
          this.$message.error('查询失败：' + res.message)
        }
      }).catch((err) => {
        this.loading = false
        this.$message.error('查询错误：' + err.message)
      })
    },

    /**
     * 分页变化处理
     */
    handleTableChange(pagination) {
      this.loadData(pagination)
    },

    /**
     * 关闭弹窗
     */
    handleCancel() {
      this.visible = false
      this.tableData = []
      this.pagination.current = 1
      this.pagination.total = 0
    },

    /**
     * 单个删除
     */
    singleDelete(record) {
      // 检查订单状态是否为6（未开始）
      if (record.orderStatus !== 6) {
        this.$message.warning('只能删除未开始状态的订单！');
        return;
      }

      const param = [{ 'id': record.id }]
      this.sssOrderDelete(param)
    },
    /**
     * 批量删除
     */
    batchDelete() {
      // 检查所有选中的订单状态是否都为6（未开始）
      const canDelete = this.selectedRows.every(record => record.orderStatus === 6);
      if (!canDelete) {
        this.$message.warning('只能删除未开始状态的订单！');
        return;
      }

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
    onSelectChange(selectedRowKeys, selectedRows) {
      this.selectedRowKeys = selectedRowKeys
      this.selectedRows = selectedRows
    },
  }
}
</script>

<style lang="less" scoped>
.ant-table-wrapper {
  margin-top: 0;
}
</style>