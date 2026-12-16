import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32
 
class CounterPub(Node):
    def __init__(self):
        super().__init__('float_publisher')
        self.pub = self.create_publisher(Float32, '/float_count', 10)
        self.timer = self.create_timer(0.5, self.tick)    # 2 Hz
        self.count = 0.0
 
    def tick(self):
        msg = Float32()
        msg.data = self.count
        self.pub.publish(msg)
        self.count += 0.1


def main(args=None):
    rclpy.init(args=args)
    node = CounterPub()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()


if __name__ == '__main__':
    main()
