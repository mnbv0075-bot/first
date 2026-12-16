import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32
 
class CounterSub(Node):
    def __init__(self):
        super().__init__('obstable_sub')
        self.sub = self.create_subscription(Float32, '/dist_monitor', self.on_msg, 20)
        self.counter = 0
        self.avg10 = 0.0
 
    def on_msg(self, msg):
        if self.counter == 10:
            self.avg10 = self.avg10 / 10
            self.get_logger().info(f'front_dist: {msg.data:.1f} m (avg10: {self.avg10:.2f})')
            self.counter = 0
            self.avg10 = 0
        else:
            self.get_logger().info('front_dist:%.1f m' % msg.data)
            self.avg10 += msg.data
            self.counter += 1


def main(args=None):
    rclpy.init(args=args)
    node = CounterSub()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()


if __name__ == '__main__':
    main()
