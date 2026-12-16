import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32, String

ALPHA = 0.3

class CounterPub(Node):
    def __init__(self):
        super().__init__('float_publisher')
        self.sub = self.dist_sub(Float32, '/dist_monitor', self.dist, 20)
        self.pub = self.pub_speed(Float32, '/approach_speed', 20)
        self.pub = self.pub_ttc(Float32, '/ttc', 20)
        self.pub = self.pub_aeb_state(String, '/aev_state', 20)
        self.timer = self.create_timer(0.05, self.tick)

        self.front = None
        self.prev_d = None
        self.speed = 0
        self.prev_t = None
        self.v = 0.0
        self.stopped = False
 
    def tick(self):
        print(f'{get_speed()}')
    
    def get_speed(self):
        now = self.get_clock().now()
        if self.prev_d is not None:
            dt = (now - self.prev_t).nanoseconds * 1e-9
            v_raw = (self.prev - d) / dt
            self.speed = ALPHA * v_raw + (1 - ALPHA) * self.speed
        self.prev_d = self.dist
        self.prev_t = now
        self.front = self.dist

def main(args=None):
    rclpy.init(args=args)
    node = CounterPub()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()


if __name__ == '__main__':
    main()
