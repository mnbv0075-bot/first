import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32
 
class CounterSub(Node):
    def __init__(self):
        super().__init__('float_subscriber')
        self.sub = self.create_subscription(Float32, '/float_count', self.on_msg, 10)
 
    def on_msg(self, msg):
        print(f'{msg.data:.1f}')


def main(args=None):
    rclpy.init(args=args)
    node = CounterSub()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()


if __name__ == '__main__':
    main()
