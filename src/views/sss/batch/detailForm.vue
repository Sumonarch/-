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
        :pagination="pagination"
        @change="handleTableChange"
        size="middle"
        :expandIconAsCell="true"
        :expandIconColumnIndex="0"
      >
        <!-- 主表列定义 -->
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
  </a-modal>
</template>

<script>
import { sssBatchDetail } from '@/api/modular/sss/batchManage'
import { sysDictTypeDropDown } from '@/api/modular/system/dictManage'

export default {
  data() {
    return {
      // 播种明细相关
      sowingDetailVisible: false,
      sowingDetails: [],
      visible: false,
      confirmLoading: false,
      loading: false,
      tableData: [],
      orderStatus: [], // 订单状态
      batchId: null, 
      // 分页配置
      pagination: {
        current: 1,
        pageSize: 10,
        total: 0,
        showSizeChanger: true,
        pageSizeOptions: ['10', '50', '100'],
        showTotal: total => `共 ${total} 条`
      },

      // 主表列定义 - 订单列表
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
          title: '推单时间',
          dataIndex: 'pushTime',
        },
        {
          title: '必盘补货',
          dataIndex: 'mustReplenish',
          scopedSlots: { customRender: 'mustReplenish' }
        },
        {
          title: '播种状态',
          dataIndex: 'orderStatus',
          scopedSlots: { customRender: 'orderStatus' }
        },
        {
          title: '波次号',
          dataIndex: 'batch.batchCode',
        },
        {
          title: '完成时间',
          dataIndex: 'completeTime',
          width: 120,
        },
      ],
      
      // 子表格列定义 - 订单明细
      innerColumns: [
        {
          title: '错误信息',
          dataIndex: 'errorMsg',
          width: 180,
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
          title: '库存',
          dataIndex: 'stock',
        },
        {
          title: '低价品',
          dataIndex: 'isLowPrice',
          scopedSlots: { customRender: 'isLowPrice' }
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
          title: '操作',
          width: 100,
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        }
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

    loadData (pager = { current: 1, pageSize: 10 }) {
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
      this.onSowingDetailClose() // 关闭抽屉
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

<style lang="less" scoped>
.ant-table-wrapper {
  margin-top: 0;
}
</style>