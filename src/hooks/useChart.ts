// 组件加载 → 创建图表 + 监听窗口缩放；组件销毁 → 关掉监听、销毁图表，全程自动管理
import {onMounted, onUnmounted, type Ref, shallowRef} from "vue";
import * as echarts from  "echarts"
export function useChart(chartRef: Ref<HTMLElement | null>, options: any) {
    // 创建图表实例
    const chartInstance=shallowRef<echarts.ECharts>()
    // 初始化图表
    const initChart = () => {
        chartInstance.value = echarts.init(chartRef.value);
        chartInstance.value.setOption(options);
    };
    // 图表缩放
    const resizeChart = () => {
        chartInstance.value?.resize();
    }
    // 监听窗口缩放
    onMounted(() => {
        initChart();
        window.addEventListener('resize',resizeChart );
    });
    // 组件卸载，销毁图表
    onUnmounted(() => {
        window.removeEventListener('resize', () =>resizeChart );
        chartInstance.value?.dispose();
    });
}