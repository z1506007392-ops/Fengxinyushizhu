# 起真的后端，只把等待时间缩短，测试用
import importlib.util,os,sys
sp=importlib.util.spec_from_file_location("d",os.environ["PROG"]);d=importlib.util.module_from_spec(sp);sp.loader.exec_module(d)
d.MAIL_FIRST_WAIT=0.4;d.MAIL_CHANGE_WAIT=1;d.MAIL_CHANGE_MAX=2.5;d.MAIL_RETRY=(0.6,0.6,0.6,0.6,0.6,1)
o=d.Mailer.step
def step(self):
    return min(o(self),0.1)
d.Mailer.step=step
q=d.queue_mail
f=d.connect
d.main(sys.argv[1:])
